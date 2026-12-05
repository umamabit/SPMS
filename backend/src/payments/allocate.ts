export type InstStatus = 'PENDING' | 'PARTIAL' | 'PAID' | 'OVERDUE';

export interface AllocInstallment {
  id: string;
  number: number;
  amountDue: number;
  amountPaid: number;
  lateFee: number;
  dueDate: Date;
}

export interface AllocResult {
  allocations: { installmentId: string; amount: number }[];
  updated: { id: string; amountPaid: number; status: InstStatus }[];
  fullyPaid: boolean;
}

/** All arithmetic in integer paisa to avoid float drift. */
const P = (x: number) => Math.round(x * 100);

export function installmentStatus(i: { amountDue: number; amountPaid: number; lateFee: number; dueDate: Date }, today: Date): InstStatus {
  const bal = P(i.amountDue) + P(i.lateFee) - P(i.amountPaid);
  if (bal <= 0) return 'PAID';
  if (i.dueDate < today) return 'OVERDUE';
  return P(i.amountPaid) > 0 ? 'PARTIAL' : 'PENDING';
}

/** Apply a payment to the oldest unpaid installments first. Rejects non-positive amounts and overpayment. */
export function allocatePayment(insts: AllocInstallment[], amount: number, today: Date): AllocResult {
  let left = P(amount);
  if (left <= 0) throw new Error('Amount must be greater than 0');
  const sorted = [...insts].sort((a, b) => a.number - b.number);
  const outstanding = sorted.reduce((s, i) => s + Math.max(0, P(i.amountDue) + P(i.lateFee) - P(i.amountPaid)), 0);
  if (left > outstanding) throw new Error(`Amount exceeds outstanding balance of ${outstanding / 100}`);

  const allocations: AllocResult['allocations'] = [];
  const updated: AllocResult['updated'] = [];
  for (const i of sorted) {
    if (left === 0) break;
    const bal = P(i.amountDue) + P(i.lateFee) - P(i.amountPaid);
    if (bal <= 0) continue;
    const take = Math.min(bal, left);
    left -= take;
    const paid = (P(i.amountPaid) + take) / 100;
    allocations.push({ installmentId: i.id, amount: take / 100 });
    updated.push({ id: i.id, amountPaid: paid, status: installmentStatus({ ...i, amountPaid: paid }, today) });
  }
  return { allocations, updated, fullyPaid: P(amount) === outstanding };
}

/** Undo a payment's allocations and recompute installment statuses. */
export function reverseAllocations(insts: AllocInstallment[], allocations: { installmentId: string; amount: number }[], today: Date): AllocResult['updated'] {
  return allocations.map((a) => {
    const i = insts.find((x) => x.id === a.installmentId);
    if (!i) throw new Error(`Installment ${a.installmentId} not found`);
    const paid = (P(i.amountPaid) - P(a.amount)) / 100;
    return { id: i.id, amountPaid: paid, status: installmentStatus({ ...i, amountPaid: paid }, today) };
  });
}
