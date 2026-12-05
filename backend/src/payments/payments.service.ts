import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PaymentMode, Prisma } from '@prisma/client';
import { AuditService } from '../audit/audit.service';
import { presentInstallment, summarize } from '../bookings/ledger';
import { nextNumber } from '../common/counter';
import { localDayRange, todayUtc } from '../common/dates';
import { toNum } from '../common/decimal';
import { paged } from '../common/pagination';
import { PrismaService } from '../prisma/prisma.service';
import { SettingsService } from '../settings/settings.service';
import { allocatePayment, AllocInstallment, reverseAllocations } from './allocate';
import { PaymentQuery, RecordPaymentDto, ReverseDto } from './dto';

const TX = { timeout: 15000 };
const REFERENCE_REQUIRED: PaymentMode[] = ['BANK_TRANSFER', 'CHEQUE', 'ONLINE'];

const toAlloc = (i: { id: string; number: number; amountDue: Prisma.Decimal; amountPaid: Prisma.Decimal; lateFee: Prisma.Decimal; dueDate: Date }): AllocInstallment => ({
  id: i.id,
  number: i.number,
  amountDue: toNum(i.amountDue),
  amountPaid: toNum(i.amountPaid),
  lateFee: toNum(i.lateFee),
  dueDate: i.dueDate,
});

/** Booking totals after applying `updated` paid amounts to `insts`. */
function totalsAfter(insts: { id: string; amountDue: Prisma.Decimal; amountPaid: Prisma.Decimal; lateFee: Prisma.Decimal }[], updated: { id: string; amountPaid: number }[]) {
  const paid = new Map(updated.map((u) => [u.id, u.amountPaid]));
  let due = 0, totalPaid = 0;
  for (const i of insts) {
    due += Math.round((toNum(i.amountDue) + toNum(i.lateFee)) * 100);
    totalPaid += Math.round((paid.get(i.id) ?? toNum(i.amountPaid)) * 100);
  }
  return { totalPaidAfter: totalPaid / 100, remainingAfter: (due - totalPaid) / 100 };
}

@Injectable()
export class PaymentsService {
  constructor(private prisma: PrismaService, private audit: AuditService, private settings: SettingsService) {}

  /** Cashier search: plot number, customer name, CNIC, phone, or booking number. */
  async lookup(q: string) {
    const term = q.trim();
    if (term.length < 1) return [];
    const bookings = await this.prisma.booking.findMany({
      where: {
        status: { in: ['ACTIVE', 'PAID'] },
        OR: [
          { bookingNo: { contains: term, mode: 'insensitive' } },
          { plot: { plotNumber: { equals: term, mode: 'insensitive' } } },
          { customer: { fullName: { contains: term, mode: 'insensitive' } } },
          { customer: { cnic: { contains: term } } },
          { customer: { phone: { contains: term } } },
        ],
      },
      include: { customer: true, plot: { include: { block: { include: { phase: true } } } }, installments: true },
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
      take: 20,
    });
    const today = todayUtc();
    return bookings.map(({ installments, ...b }) => ({ ...b, summary: summarize(toNum(b.netAmount), installments.map((i) => presentInstallment(i, today))) }));
  }

  async record(dto: RecordPaymentDto, userId: string) {
    if (REFERENCE_REQUIRED.includes(dto.mode) && !dto.reference?.trim()) throw new BadRequestException(`A reference number is required for ${dto.mode.replace('_', ' ').toLowerCase()} payments`);
    const paidAt = dto.paidAt ? new Date(dto.paidAt) : new Date();
    if (paidAt.getTime() > Date.now() + 60_000) throw new BadRequestException('Payment date cannot be in the future');

    const payment = await this.prisma.$transaction(async (tx) => {
      // Row lock: two cashiers paying the same booking serialize here, so balances never go negative.
      const locked = await tx.$queryRaw<{ id: string }[]>`SELECT id FROM "Booking" WHERE id = ${dto.bookingId} FOR UPDATE`;
      if (!locked.length) throw new NotFoundException('Booking not found');
      const b = await tx.booking.findUniqueOrThrow({ where: { id: dto.bookingId }, include: { installments: { orderBy: { number: 'asc' } } } });
      if (b.status !== 'ACTIVE') throw new BadRequestException(b.status === 'PAID' ? 'This booking is already paid in full' : 'This booking is cancelled');

      let result;
      try {
        result = allocatePayment(b.installments.map(toAlloc), dto.amount, todayUtc());
      } catch (e) {
        throw new BadRequestException((e as Error).message);
      }
      const receiptNo = await nextNumber(tx, 'receipt');
      const p = await tx.payment.create({
        data: {
          receiptNo,
          bookingId: b.id,
          amount: dto.amount,
          mode: dto.mode,
          reference: dto.reference?.trim() || null,
          paidAt,
          notes: dto.notes,
          collectedById: userId,
          ...totalsAfter(b.installments, result.updated),
          allocations: { create: result.allocations.map((a) => ({ installmentId: a.installmentId, amount: a.amount })) },
        },
      });
      for (const u of result.updated) await tx.installment.update({ where: { id: u.id }, data: { amountPaid: u.amountPaid, status: u.status } });
      if (result.fullyPaid) {
        await tx.booking.update({ where: { id: b.id }, data: { status: 'PAID' } });
        await tx.plot.update({ where: { id: b.plotId }, data: { status: 'SOLD' } });
      }
      await this.audit.log(tx, userId, 'PAYMENT_RECORDED', 'Payment', p.id, {
        receiptNo, bookingId: b.id, bookingNo: b.bookingNo, amount: dto.amount, mode: dto.mode, reference: dto.reference, allocations: result.allocations, fullyPaid: result.fullyPaid,
      });
      return p;
    }, TX);
    return this.receipt(payment.id);
  }

  async reverse(id: string, dto: ReverseDto, userId: string) {
    const reversal = await this.prisma.$transaction(async (tx) => {
      const orig = await tx.payment.findUnique({ where: { id }, include: { allocations: true } });
      if (!orig) throw new NotFoundException('Payment not found');
      if (orig.reversalOfId) throw new BadRequestException('A reversal entry cannot itself be reversed');
      await tx.$queryRaw`SELECT id FROM "Booking" WHERE id = ${orig.bookingId} FOR UPDATE`;
      const fresh = await tx.payment.findUniqueOrThrow({ where: { id } });
      if (fresh.isReversed) throw new ConflictException('This payment has already been reversed');
      const b = await tx.booking.findUniqueOrThrow({ where: { id: orig.bookingId }, include: { installments: true } });

      const allocs = orig.allocations.map((a) => ({ installmentId: a.installmentId, amount: toNum(a.amount) }));
      const updated = reverseAllocations(b.installments.map(toAlloc), allocs, todayUtc());
      const receiptNo = await nextNumber(tx, 'receipt');
      const r = await tx.payment.create({
        data: {
          receiptNo,
          bookingId: b.id,
          amount: -toNum(orig.amount),
          mode: orig.mode,
          reference: orig.reference,
          paidAt: new Date(),
          notes: `Reversal of ${orig.receiptNo}: ${dto.reason}`,
          collectedById: userId,
          reversalOfId: orig.id,
          ...totalsAfter(b.installments, updated),
          allocations: { create: allocs.map((a) => ({ installmentId: a.installmentId, amount: -a.amount })) },
        },
      });
      await tx.payment.update({ where: { id: orig.id }, data: { isReversed: true } });
      for (const u of updated) await tx.installment.update({ where: { id: u.id }, data: { amountPaid: u.amountPaid, status: u.status } });
      if (b.status === 'PAID') {
        await tx.booking.update({ where: { id: b.id }, data: { status: 'ACTIVE' } });
        await tx.plot.update({ where: { id: b.plotId }, data: { status: b.paymentType === 'FULL' ? 'RESERVED' : 'BOOKED' } });
      }
      await this.audit.log(tx, userId, 'PAYMENT_REVERSED', 'Payment', orig.id, { originalReceipt: orig.receiptNo, reversalReceipt: receiptNo, amount: toNum(orig.amount), reason: dto.reason });
      return r;
    }, TX);
    return this.receipt(reversal.id);
  }

  async list(q: PaymentQuery) {
    const where: Prisma.PaymentWhereInput = {
      mode: q.mode,
      collectedById: q.collectedById,
      bookingId: q.bookingId,
      paidAt: q.from || q.to ? { gte: q.from ? new Date(q.from + 'T00:00:00') : undefined, lt: q.to ? new Date(new Date(q.to + 'T00:00:00').getTime() + 86_400_000) : undefined } : undefined,
      OR: q.q ? [{ receiptNo: { contains: q.q, mode: 'insensitive' } }, { booking: { bookingNo: { contains: q.q, mode: 'insensitive' } } }, { booking: { customer: { fullName: { contains: q.q, mode: 'insensitive' } } } }] : undefined,
    };
    const [items, total, sum] = await Promise.all([
      this.prisma.payment.findMany({
        where,
        include: { collectedBy: { select: { name: true } }, booking: { select: { bookingNo: true, customer: { select: { fullName: true } }, plot: { select: { plotNumber: true, block: { select: { name: true, phase: { select: { name: true } } } } } } } } },
        orderBy: { paidAt: 'desc' },
        skip: (q.page - 1) * q.pageSize,
        take: q.pageSize,
      }),
      this.prisma.payment.count({ where }),
      this.prisma.payment.aggregate({ where, _sum: { amount: true } }),
    ]);
    return { ...paged(items, total, q), totalAmount: toNum(sum._sum.amount) };
  }

  /** The current user's collection log for one local calendar day (default today). */
  async mine(userId: string, date?: string) {
    const { start, end } = localDayRange(date ? new Date(date + 'T12:00:00') : new Date());
    const items = await this.prisma.payment.findMany({
      where: { collectedById: userId, createdAt: { gte: start, lt: end } },
      include: { booking: { select: { bookingNo: true, customer: { select: { fullName: true } }, plot: { select: { plotNumber: true, block: { select: { name: true } } } } } } },
      orderBy: { createdAt: 'desc' },
    });
    const byMode: Record<string, number> = {};
    for (const p of items) byMode[p.mode] = (byMode[p.mode] ?? 0) + toNum(p.amount);
    return { date: start, items, total: items.reduce((s, p) => s + toNum(p.amount), 0), byMode };
  }

  async receipt(id: string) {
    const p = await this.prisma.payment.findUnique({
      where: { id },
      include: {
        collectedBy: { select: { name: true } },
        reversalOf: { select: { receiptNo: true } },
        reversedBy: { select: { receiptNo: true } },
        allocations: { include: { installment: { select: { number: true, label: true, dueDate: true } } } },
        booking: { include: { customer: true, plot: { include: { block: { include: { phase: true } } } }, installments: true } },
      },
    });
    if (!p) throw new NotFoundException('Payment not found');
    const society = await this.settings.getSociety();
    const today = todayUtc();
    const current = summarize(toNum(p.booking.netAmount), p.booking.installments.map((i) => presentInstallment(i, today)));
    // Receipts show the account as it stood right after this entry. "Next due" is only meaningful
    // on the latest entry; on an older reprint it would describe a later state.
    const latest = await this.prisma.payment.findFirst({ where: { bookingId: p.bookingId }, orderBy: { createdAt: 'desc' }, select: { id: true } });
    const summary =
      p.totalPaidAfter === null
        ? current
        : { ...current, totalPaid: toNum(p.totalPaidAfter), remaining: toNum(p.remainingAfter), nextDue: latest?.id === p.id ? current.nextDue : null };
    const { installments: _i, ...booking } = p.booking;
    return {
      id: p.id,
      receiptNo: p.receiptNo,
      amount: toNum(p.amount),
      mode: p.mode,
      reference: p.reference,
      paidAt: p.paidAt,
      createdAt: p.createdAt,
      notes: p.notes,
      isReversed: p.isReversed,
      reversalOf: p.reversalOf?.receiptNo ?? null,
      reversedBy: p.reversedBy?.receiptNo ?? null,
      collectedBy: p.collectedBy.name,
      allocations: p.allocations.map((a) => ({ label: a.installment.label, number: a.installment.number, dueDate: a.installment.dueDate, amount: toNum(a.amount) })),
      booking,
      summary,
      society: { name: society.name, address: society.address, city: society.city, phone: society.phone, email: society.email },
    };
  }
}
