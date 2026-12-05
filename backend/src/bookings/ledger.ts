import { Installment } from '@prisma/client';
import { daysBetween } from '../common/dates';
import { money, toNum } from '../common/decimal';
import { installmentStatus } from '../payments/allocate';

/**
 * A row is locked (cannot be dropped by a schedule override) once money or a fee has touched it:
 * deleting it would orphan payment allocations or silently erase a late fee.
 */
export function isLocked(i: { amountPaid: unknown; lateFee: unknown; _count?: { allocations: number } }): boolean {
  return (i._count?.allocations ?? 0) > 0 || toNum(i.amountPaid as number) > 0 || toNum(i.lateFee as number) > 0;
}

/** Installment as returned by the API: numbers instead of Decimals, live status, days overdue, lock flag. */
export function presentInstallment(i: Installment & { _count?: { allocations: number } }, today: Date) {
  const amountDue = toNum(i.amountDue), amountPaid = toNum(i.amountPaid), lateFee = toNum(i.lateFee);
  const status = installmentStatus({ amountDue, amountPaid, lateFee, dueDate: i.dueDate }, today);
  return {
    id: i.id,
    number: i.number,
    label: i.label,
    dueDate: i.dueDate,
    amountDue,
    amountPaid,
    lateFee,
    balance: money(amountDue + lateFee - amountPaid),
    status,
    daysOverdue: status === 'OVERDUE' ? daysBetween(i.dueDate, today) : 0,
    locked: isLocked(i),
  };
}

export type PresentedInstallment = ReturnType<typeof presentInstallment>;

/** Totals for a booking ledger. */
export function summarize(netAmount: number, insts: PresentedInstallment[]) {
  const totalDue = money(insts.reduce((s, i) => s + i.amountDue + i.lateFee, 0));
  const totalPaid = money(insts.reduce((s, i) => s + i.amountPaid, 0));
  const lateFees = money(insts.reduce((s, i) => s + i.lateFee, 0));
  const next = insts.filter((i) => i.balance > 0).sort((a, b) => a.number - b.number)[0];
  const overdue = insts.filter((i) => i.status === 'OVERDUE');
  return {
    netAmount,
    lateFees,
    totalDue,
    totalPaid,
    remaining: money(totalDue - totalPaid),
    nextDue: next ? { installmentId: next.id, label: next.label, dueDate: next.dueDate, amount: next.balance } : null,
    overdueAmount: money(overdue.reduce((s, i) => s + i.balance, 0)),
    overdueCount: overdue.length,
  };
}
