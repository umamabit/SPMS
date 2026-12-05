import { Injectable } from '@nestjs/common';
import { PaymentMode, Prisma } from '@prisma/client';
import { presentInstallment, summarize } from '../bookings/ledger';
import { todayUtc } from '../common/dates';
import { money, toNum } from '../common/decimal';
import { Column } from '../common/pdf';
import { PrismaService } from '../prisma/prisma.service';

export interface Report {
  title: string;
  subtitle?: string;
  columns: Column[];
  rows: Record<string, unknown>[];
  totals?: Record<string, unknown>;
  extra?: Record<string, unknown>;
}

export interface RangeQuery {
  from?: string;
  to?: string;
}

const dayStart = (s: string) => new Date(s + 'T00:00:00');
const dayAfter = (s: string) => new Date(dayStart(s).getTime() + 86_400_000);
const rangeLabel = (q: RangeQuery) => (q.from || q.to ? `${q.from ?? 'start'} to ${q.to ?? 'today'}` : 'All time');
const plotLabel = (p: { plotNumber: string; block: { name: string; phase: { name: string } } }) => `${p.block.phase.name} / ${p.block.name} / ${p.plotNumber}`;

@Injectable()
export class ReportsService {
  constructor(private prisma: PrismaService) {}

  async dashboard() {
    const today = todayUtc();
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const yearAgo = new Date(now.getFullYear(), now.getMonth() - 11, 1);
    const [plots, sales, collectedMonth, active, newLeads, monthly, recent] = await Promise.all([
      this.prisma.plot.groupBy({ by: ['status'], _count: { _all: true } }),
      this.prisma.booking.aggregate({ where: { status: { not: 'CANCELLED' } }, _sum: { netAmount: true }, _count: { _all: true } }),
      this.prisma.payment.aggregate({ where: { paidAt: { gte: monthStart } }, _sum: { amount: true } }),
      this.prisma.booking.findMany({ where: { status: 'ACTIVE' }, select: { netAmount: true, installments: true } }),
      this.prisma.lead.count({ where: { status: 'NEW' } }),
      this.prisma.$queryRaw<{ month: string; amount: Prisma.Decimal }[]>`
        SELECT to_char(date_trunc('month', "paidAt"), 'YYYY-MM') AS month, SUM(amount) AS amount
        FROM "Payment" WHERE "paidAt" >= ${yearAgo} GROUP BY 1 ORDER BY 1`,
      this.prisma.payment.findMany({
        take: 8,
        orderBy: { createdAt: 'desc' },
        include: { collectedBy: { select: { name: true } }, booking: { select: { bookingNo: true, customer: { select: { fullName: true } } } } },
      }),
    ]);
    let outstanding = 0, overdueAmount = 0, overdueCount = 0;
    for (const b of active) {
      const s = summarize(toNum(b.netAmount), b.installments.map((i) => presentInstallment(i, today)));
      outstanding += s.remaining;
      overdueAmount += s.overdueAmount;
      overdueCount += s.overdueCount;
    }
    const byMonth = new Map(monthly.map((m) => [m.month, toNum(m.amount)]));
    const last12 = Array.from({ length: 12 }, (_, k) => {
      const d = new Date(now.getFullYear(), now.getMonth() - 11 + k, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      return { month: key, amount: byMonth.get(key) ?? 0 };
    });
    const plotCounts = { AVAILABLE: 0, RESERVED: 0, BOOKED: 0, SOLD: 0, total: 0 } as Record<string, number>;
    for (const p of plots) {
      plotCounts[p.status] = p._count._all;
      plotCounts.total += p._count._all;
    }
    return {
      plots: plotCounts,
      bookings: sales._count._all,
      totalSales: toNum(sales._sum.netAmount),
      collectedThisMonth: toNum(collectedMonth._sum.amount),
      outstanding: money(outstanding),
      overdueAmount: money(overdueAmount),
      overdueCount,
      newLeads,
      last12,
      recentPayments: recent.map((p) => ({ id: p.id, receiptNo: p.receiptNo, amount: toNum(p.amount), mode: p.mode, paidAt: p.paidAt, collectedBy: p.collectedBy.name, bookingNo: p.booking.bookingNo, customer: p.booking.customer.fullName })),
    };
  }

  async collections(q: RangeQuery & { collectedById?: string; mode?: PaymentMode; phaseId?: string; blockId?: string }): Promise<Report> {
    const payments = await this.prisma.payment.findMany({
      where: {
        paidAt: q.from || q.to ? { gte: q.from ? dayStart(q.from) : undefined, lt: q.to ? dayAfter(q.to) : undefined } : undefined,
        collectedById: q.collectedById || undefined,
        mode: q.mode || undefined,
        booking: q.phaseId || q.blockId ? { plot: { blockId: q.blockId || undefined, block: q.phaseId ? { phaseId: q.phaseId } : undefined } } : undefined,
      },
      include: { collectedBy: { select: { name: true } }, booking: { include: { customer: true, plot: { include: { block: { include: { phase: true } } } } } } },
      orderBy: { paidAt: 'asc' },
    });
    const byMode: Record<string, number> = { CASH: 0, BANK_TRANSFER: 0, CHEQUE: 0, ONLINE: 0 };
    const byCashier: Record<string, number> = {};
    const rows = payments.map((p) => {
      const amount = toNum(p.amount);
      byMode[p.mode] = money(byMode[p.mode] + amount);
      byCashier[p.collectedBy.name] = money((byCashier[p.collectedBy.name] ?? 0) + amount);
      return {
        paidAt: p.paidAt,
        receiptNo: p.receiptNo,
        bookingNo: p.booking.bookingNo,
        customer: p.booking.customer.fullName,
        plot: plotLabel(p.booking.plot),
        mode: p.mode.replace('_', ' '),
        reference: p.reference ?? '',
        collectedBy: p.collectedBy.name,
        amount,
      };
    });
    const total = money(rows.reduce((s, r) => s + r.amount, 0));
    return {
      title: 'Collections Report',
      subtitle: rangeLabel(q),
      columns: [
        { key: 'paidAt', header: 'Date', format: 'date', width: 58 },
        { key: 'receiptNo', header: 'Receipt', width: 58 },
        { key: 'bookingNo', header: 'Booking', width: 58 },
        { key: 'customer', header: 'Customer' },
        { key: 'plot', header: 'Plot' },
        { key: 'mode', header: 'Mode', width: 60 },
        { key: 'collectedBy', header: 'Collected by', width: 70 },
        { key: 'amount', header: 'Amount', format: 'money', width: 75 },
      ],
      rows,
      totals: { amount: total, count: rows.length },
      extra: { byMode, byCashier },
    };
  }

  async dues(): Promise<Report> {
    const today = todayUtc();
    const bookings = await this.prisma.booking.findMany({
      where: { status: 'ACTIVE' },
      include: { customer: true, plot: { include: { block: { include: { phase: true } } } }, installments: true },
      orderBy: { bookingNo: 'asc' },
    });
    const rows = bookings.map((b) => {
      const s = summarize(toNum(b.netAmount), b.installments.map((i) => presentInstallment(i, today)));
      return {
        bookingId: b.id,
        bookingNo: b.bookingNo,
        customer: b.customer.fullName,
        phone: b.customer.phone,
        plot: plotLabel(b.plot),
        paymentType: b.paymentType,
        netAmount: s.netAmount,
        totalPaid: s.totalPaid,
        remaining: s.remaining,
        overdueAmount: s.overdueAmount,
        nextDueDate: s.nextDue?.dueDate ?? null,
        nextDueAmount: s.nextDue?.amount ?? null,
      };
    }).filter((r) => r.remaining > 0);
    const sum = (k: 'netAmount' | 'totalPaid' | 'remaining' | 'overdueAmount') => money(rows.reduce((s, r) => s + r[k], 0));
    return {
      title: 'Outstanding Dues Report',
      subtitle: `As of ${today.toISOString().slice(0, 10)}`,
      columns: [
        { key: 'bookingNo', header: 'Booking', width: 58 },
        { key: 'customer', header: 'Customer' },
        { key: 'plot', header: 'Plot' },
        { key: 'netAmount', header: 'Net price', format: 'money', width: 72 },
        { key: 'totalPaid', header: 'Paid', format: 'money', width: 72 },
        { key: 'remaining', header: 'Remaining', format: 'money', width: 72 },
        { key: 'overdueAmount', header: 'Overdue', format: 'money', width: 68 },
        { key: 'nextDueDate', header: 'Next due', format: 'date', width: 58 },
      ],
      rows,
      totals: { netAmount: sum('netAmount'), totalPaid: sum('totalPaid'), remaining: sum('remaining'), overdueAmount: sum('overdueAmount'), count: rows.length },
    };
  }

  async defaulters(): Promise<Report> {
    const today = todayUtc();
    const insts = await this.prisma.installment.findMany({
      where: { dueDate: { lt: today }, status: { not: 'PAID' }, booking: { status: 'ACTIVE' } },
      include: { booking: { include: { customer: true, plot: { include: { block: { include: { phase: true } } } } } } },
      orderBy: { dueDate: 'asc' },
    });
    const rows = insts
      .map((i) => ({ i, p: presentInstallment(i, today) }))
      .filter(({ p }) => p.status === 'OVERDUE')
      .map(({ i, p }) => ({
        installmentId: i.id,
        bookingId: i.bookingId,
        bookingNo: i.booking.bookingNo,
        customer: i.booking.customer.fullName,
        phone: i.booking.customer.phone,
        plot: plotLabel(i.booking.plot),
        installment: p.label,
        dueDate: p.dueDate,
        daysOverdue: p.daysOverdue,
        amountDue: p.amountDue,
        lateFee: p.lateFee,
        balance: p.balance,
      }))
      .sort((a, b) => b.daysOverdue - a.daysOverdue);
    return {
      title: 'Overdue / Defaulters Report',
      subtitle: `As of ${today.toISOString().slice(0, 10)}`,
      columns: [
        { key: 'bookingNo', header: 'Booking', width: 58 },
        { key: 'customer', header: 'Customer' },
        { key: 'phone', header: 'Phone', width: 75 },
        { key: 'plot', header: 'Plot' },
        { key: 'installment', header: 'Installment', width: 70 },
        { key: 'dueDate', header: 'Due', format: 'date', width: 58 },
        { key: 'daysOverdue', header: 'Days', format: 'number', width: 35 },
        { key: 'balance', header: 'Balance', format: 'money', width: 72 },
      ],
      rows,
      totals: { balance: money(rows.reduce((s, r) => s + r.balance, 0)), count: rows.length, customers: new Set(rows.map((r) => r.bookingId)).size },
    };
  }

  async sales(q: RangeQuery): Promise<Report> {
    const bookings = await this.prisma.booking.findMany({
      where: { status: { not: 'CANCELLED' }, createdAt: q.from || q.to ? { gte: q.from ? dayStart(q.from) : undefined, lt: q.to ? dayAfter(q.to) : undefined } : undefined },
      include: { plot: { include: { block: { include: { phase: true } } } } },
    });
    const groups = new Map<string, { phase: string; block: string; category: string; bookings: number; sold: number; value: number }>();
    for (const b of bookings) {
      const key = `${b.plot.block.phase.name}|${b.plot.block.name}|${b.plot.category}`;
      const g = groups.get(key) ?? { phase: b.plot.block.phase.name, block: b.plot.block.name, category: b.plot.category, bookings: 0, sold: 0, value: 0 };
      g.bookings++;
      if (b.status === 'PAID') g.sold++;
      g.value = money(g.value + toNum(b.netAmount));
      groups.set(key, g);
    }
    const rows = [...groups.values()].sort((a, b) => a.phase.localeCompare(b.phase) || a.block.localeCompare(b.block) || a.category.localeCompare(b.category));
    return {
      title: 'Sales Report',
      subtitle: rangeLabel(q),
      columns: [
        { key: 'phase', header: 'Phase' },
        { key: 'block', header: 'Block' },
        { key: 'category', header: 'Category' },
        { key: 'bookings', header: 'Bookings', format: 'number', width: 60 },
        { key: 'sold', header: 'Paid in full', format: 'number', width: 70 },
        { key: 'value', header: 'Sales value', format: 'money', width: 100 },
      ],
      rows,
      totals: { bookings: bookings.length, sold: rows.reduce((s, r) => s + r.sold, 0), value: money(rows.reduce((s, r) => s + r.value, 0)) },
    };
  }
}
