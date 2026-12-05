import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AuditService } from '../audit/audit.service';
import { nextNumber } from '../common/counter';
import { parseDate, todayUtc } from '../common/dates';
import { money, toNum } from '../common/decimal';
import { paged } from '../common/pagination';
import { generateSchedule, ScheduleRow, validateCustomSchedule } from '../installments/schedule';
import { PrismaService } from '../prisma/prisma.service';
import { SettingsService } from '../settings/settings.service';
import { BookingQuery, CancelDto, CreateBookingDto, OverrideScheduleDto, PlanDto, PreviewDto, ScheduleRowDto } from './dto';
import { isLocked, presentInstallment, summarize } from './ledger';

const TX = { timeout: 15000 };

@Injectable()
export class BookingsService {
  constructor(private prisma: PrismaService, private audit: AuditService, private settings: SettingsService) {}

  private netOf(dto: PlanDto, totalPrice: number) {
    const discount = dto.discount ?? 0;
    const netAmount = money(totalPrice - discount);
    if (!(netAmount > 0)) throw new BadRequestException('Discount cannot exceed the plot price');
    return { netAmount, discount };
  }

  private planSchedule(dto: PlanDto, totalPrice: number) {
    const { netAmount, discount } = this.netOf(dto, totalPrice);
    try {
      const rows = generateSchedule({
        netAmount,
        paymentType: dto.paymentType,
        downPayment: dto.downPayment ?? 0,
        installmentCount: dto.installmentCount ?? 0,
        frequency: dto.frequency ?? 'MONTHLY',
        startDate: parseDate(dto.startDate),
      });
      return { netAmount, discount, rows };
    } catch (e) {
      throw new BadRequestException((e as Error).message);
    }
  }

  private customRows(rows: ScheduleRowDto[], netAmount: number, firstNumber = 0): ScheduleRow[] {
    const parsed = rows.map((r) => ({ dueDate: parseDate(r.dueDate), amountDue: money(r.amountDue), label: r.label }));
    try {
      validateCustomSchedule(parsed, netAmount);
    } catch (e) {
      throw new BadRequestException((e as Error).message);
    }
    return parsed.map((r, k) => ({ number: firstNumber + k, label: r.label || (firstNumber + k === 0 ? 'Down Payment' : `Installment ${firstNumber + k}`), dueDate: r.dueDate, amountDue: r.amountDue }));
  }

  async preview(dto: PreviewDto) {
    const plot = await this.prisma.plot.findUnique({ where: { id: dto.plotId } });
    if (!plot) throw new NotFoundException('Plot not found');
    const { netAmount, discount, rows } = this.planSchedule(dto, toNum(plot.totalPrice));
    return { totalAmount: toNum(plot.totalPrice), discount, netAmount, rows };
  }

  async create(dto: CreateBookingDto, userId: string) {
    if (dto.customSchedule && !dto.customPlanNote?.trim()) throw new BadRequestException('A note explaining the custom payment plan is required');
    const customer = await this.prisma.customer.findUnique({ where: { id: dto.customerId } });
    if (!customer) throw new NotFoundException('Customer not found');
    try {
      return await this.prisma.$transaction(async (tx) => {
        // Row lock: concurrent bookings of the same plot serialize here.
        const locked = await tx.$queryRaw<{ id: string; status: string; totalPrice: Prisma.Decimal }[]>`SELECT id, status, "totalPrice" FROM "Plot" WHERE id = ${dto.plotId} FOR UPDATE`;
        if (!locked.length) throw new NotFoundException('Plot not found');
        if (locked[0].status !== 'AVAILABLE') throw new ConflictException(`Plot is not available (status: ${locked[0].status})`);
        const totalAmount = toNum(locked[0].totalPrice);
        const plan = dto.customSchedule ? this.netOf(dto, totalAmount) : this.planSchedule(dto, totalAmount);
        const rows = dto.customSchedule ? this.customRows(dto.customSchedule, plan.netAmount) : (plan as ReturnType<typeof this.planSchedule>).rows;
        const bookingNo = await nextNumber(tx, 'booking');
        const booking = await tx.booking.create({
          data: {
            bookingNo,
            plotId: dto.plotId,
            customerId: dto.customerId,
            paymentType: dto.paymentType,
            totalAmount,
            discount: plan.discount,
            netAmount: plan.netAmount,
            downPayment: dto.paymentType === 'INSTALLMENT' ? rows[0].amountDue : 0,
            installmentCount: dto.paymentType === 'INSTALLMENT' ? rows.length - 1 : 0,
            frequency: dto.paymentType === 'INSTALLMENT' ? (dto.frequency ?? 'MONTHLY') : null,
            startDate: parseDate(dto.startDate),
            isCustomPlan: !!dto.customSchedule,
            customPlanNote: dto.customPlanNote,
            createdById: userId,
            installments: { create: rows.map((r) => ({ number: r.number, label: r.label, dueDate: r.dueDate, amountDue: r.amountDue })) },
          },
        });
        await tx.plot.update({ where: { id: dto.plotId }, data: { status: dto.paymentType === 'FULL' ? 'RESERVED' : 'BOOKED' } });
        await tx.lead.updateMany({ where: { plotId: dto.plotId, status: { in: ['NEW', 'CONTACTED'] }, phone: customer.phone }, data: { status: 'CONVERTED' } });
        await this.audit.log(tx, userId, 'BOOKING_CREATED', 'Booking', booking.id, {
          bookingNo, plotId: dto.plotId, customerId: dto.customerId, paymentType: dto.paymentType, netAmount: plan.netAmount, discount: plan.discount, customPlan: !!dto.customSchedule, note: dto.customPlanNote,
        });
        return booking;
      }, TX);
    } catch (e) {
      // Partial unique index booking_active_plot_unique is the final backstop against races.
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') throw new ConflictException('Plot is already booked');
      throw e;
    }
  }

  async list(q: BookingQuery) {
    const where: Prisma.BookingWhereInput = {
      status: q.status,
      OR: q.q
        ? [
            { bookingNo: { contains: q.q, mode: 'insensitive' } },
            { customer: { fullName: { contains: q.q, mode: 'insensitive' } } },
            { customer: { cnic: { contains: q.q } } },
            { plot: { plotNumber: { contains: q.q, mode: 'insensitive' } } },
          ]
        : undefined,
    };
    const [rows, total] = await Promise.all([
      this.prisma.booking.findMany({
        where,
        include: { customer: true, plot: { include: { block: { include: { phase: true } } } }, installments: true },
        orderBy: { createdAt: 'desc' },
        skip: (q.page - 1) * q.pageSize,
        take: q.pageSize,
      }),
      this.prisma.booking.count({ where }),
    ]);
    const today = todayUtc();
    const items = rows.map(({ installments, ...b }) => ({ ...b, summary: summarize(toNum(b.netAmount), installments.map((i) => presentInstallment(i, today))) }));
    return paged(items, total, q);
  }

  async get(id: string) {
    const b = await this.prisma.booking.findUnique({
      where: { id },
      include: {
        customer: true,
        plot: { include: { block: { include: { phase: true } } } },
        createdBy: { select: { name: true } },
        installments: { orderBy: { number: 'asc' }, include: { _count: { select: { allocations: true } } } },
        payments: { include: { collectedBy: { select: { name: true } } }, orderBy: { paidAt: 'desc' } },
      },
    });
    if (!b) throw new NotFoundException('Booking not found');
    const today = todayUtc();
    const installments = b.installments.map((i) => presentInstallment(i, today));
    return { ...b, installments, summary: summarize(toNum(b.netAmount), installments) };
  }

  /** Replace the not-yet-paid part of the schedule. Installments that received any payment stay as they are. */
  async overrideSchedule(id: string, dto: OverrideScheduleDto, userId: string) {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "Booking" WHERE id = ${id} FOR UPDATE`;
      const b = await tx.booking.findUnique({ where: { id }, include: { installments: { include: { _count: { select: { allocations: true } } }, orderBy: { number: 'asc' } } } });
      if (!b) throw new NotFoundException('Booking not found');
      if (b.status !== 'ACTIVE') throw new BadRequestException('Only active bookings can be rescheduled');
      const keep = b.installments.filter((i) => isLocked(i));
      const drop = b.installments.filter((i) => !keep.includes(i));
      const keptTotal = money(keep.reduce((s, i) => s + toNum(i.amountDue), 0));
      const firstNumber = keep.length ? Math.max(...keep.map((i) => i.number)) + 1 : 0;
      const rows = this.customRows(dto.rows, money(toNum(b.netAmount) - keptTotal), firstNumber);
      const lastKept = keep[keep.length - 1];
      if (lastKept && rows[0].dueDate < lastKept.dueDate) throw new BadRequestException('New due dates must be on or after the last paid installment');
      await tx.installment.deleteMany({ where: { id: { in: drop.map((i) => i.id) } } });
      await tx.installment.createMany({ data: rows.map((r) => ({ bookingId: id, number: r.number, label: r.label, dueDate: r.dueDate, amountDue: r.amountDue })) });
      await tx.booking.update({
        where: { id },
        data: { isCustomPlan: true, customPlanNote: dto.note, installmentCount: keep.filter((i) => i.number > 0).length + rows.filter((r) => r.number > 0).length },
      });
      await this.audit.log(tx, userId, 'SCHEDULE_OVERRIDDEN', 'Booking', id, {
        note: dto.note,
        removed: drop.map((i) => ({ number: i.number, dueDate: i.dueDate, amountDue: toNum(i.amountDue), lateFee: toNum(i.lateFee) })),
        added: rows,
      });
      return { ok: true };
    }, TX);
  }

  async cancel(id: string, dto: CancelDto, userId: string) {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "Booking" WHERE id = ${id} FOR UPDATE`;
      const b = await tx.booking.findUnique({ where: { id } });
      if (!b) throw new NotFoundException('Booking not found');
      if (b.status === 'CANCELLED') throw new BadRequestException('Booking is already cancelled');
      await tx.booking.update({ where: { id }, data: { status: 'CANCELLED', cancelReason: dto.reason } });
      await tx.plot.update({ where: { id: b.plotId }, data: { status: 'AVAILABLE' } });
      await this.audit.log(tx, userId, 'BOOKING_CANCELLED', 'Booking', id, { bookingNo: b.bookingNo, reason: dto.reason, previousStatus: b.status });
      return { ok: true };
    }, TX);
  }

  async applyLateFee(installmentId: string, userId: string) {
    const s = await this.settings.getSociety();
    if (!s.lateFeeEnabled) throw new BadRequestException('Late fees are disabled in Settings');
    return this.prisma.$transaction(async (tx) => {
      const found = await tx.installment.findUnique({ where: { id: installmentId }, select: { bookingId: true } });
      if (!found) throw new NotFoundException('Installment not found');
      // Same booking-row lock as payments, so a fee can't land on a booking that a concurrent payment just closed.
      await tx.$queryRaw`SELECT id FROM "Booking" WHERE id = ${found.bookingId} FOR UPDATE`;
      const i = await tx.installment.findUniqueOrThrow({ where: { id: installmentId }, include: { booking: true } });
      if (i.booking.status !== 'ACTIVE') throw new BadRequestException('Booking is not active');
      const p = presentInstallment(i, todayUtc());
      if (p.status !== 'OVERDUE') throw new BadRequestException('Installment is not overdue');
      if (p.daysOverdue <= s.graceDays) throw new BadRequestException(`Installment is within the ${s.graceDays}-day grace period`);
      if (p.lateFee > 0) throw new BadRequestException('A late fee has already been applied to this installment');
      const fee = s.lateFeeType === 'PERCENT' ? Math.round((p.amountDue * toNum(s.lateFeeValue)) / 100) : toNum(s.lateFeeValue);
      if (!(fee > 0)) throw new BadRequestException('Configured late fee is zero');
      const u = await tx.installment.update({ where: { id: installmentId }, data: { lateFee: fee, status: 'OVERDUE' } });
      await this.audit.log(tx, userId, 'LATE_FEE_APPLIED', 'Installment', installmentId, { bookingId: i.bookingId, number: i.number, fee });
      return u;
    }, TX);
  }
}
