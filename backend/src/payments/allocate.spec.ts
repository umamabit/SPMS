import { allocatePayment, installmentStatus, reverseAllocations } from './allocate';

const d = (s: string) => new Date(s + 'T00:00:00Z');
const today = d('2026-03-15');
const mk = () => [
  { id: 'a', number: 0, amountDue: 100, amountPaid: 100, lateFee: 0, dueDate: d('2026-01-01') },
  { id: 'b', number: 1, amountDue: 100, amountPaid: 0, lateFee: 0, dueDate: d('2026-02-01') },
  { id: 'c', number: 2, amountDue: 100, amountPaid: 0, lateFee: 10, dueDate: d('2026-04-01') },
];

describe('allocatePayment', () => {
  it('fills oldest first, partial on next', () => {
    const r = allocatePayment(mk(), 150, today);
    expect(r.allocations).toEqual([{ installmentId: 'b', amount: 100 }, { installmentId: 'c', amount: 50 }]);
    expect(r.updated).toEqual([{ id: 'b', amountPaid: 100, status: 'PAID' }, { id: 'c', amountPaid: 50, status: 'PARTIAL' }]);
    expect(r.fullyPaid).toBe(false);
  });

  it('includes late fee and reports fully paid', () => {
    expect(allocatePayment(mk(), 210, today).fullyPaid).toBe(true);
  });

  it('handles fractional amounts without float drift', () => {
    const insts = [{ id: 'x', number: 0, amountDue: 0.3, amountPaid: 0, lateFee: 0, dueDate: d('2026-04-01') }];
    const r1 = allocatePayment(insts, 0.1, today);
    insts[0].amountPaid = r1.updated[0].amountPaid;
    const r2 = allocatePayment(insts, 0.2, today);
    expect(r2.fullyPaid).toBe(true);
    expect(r2.updated[0]).toEqual({ id: 'x', amountPaid: 0.3, status: 'PAID' });
  });

  it('rejects overpayment and non-positive', () => {
    expect(() => allocatePayment(mk(), 210.01, today)).toThrow(/exceeds/i);
    expect(() => allocatePayment(mk(), 0, today)).toThrow();
    expect(() => allocatePayment(mk(), -5, today)).toThrow();
  });
});

describe('installmentStatus', () => {
  it('overdue when past due with balance', () => {
    expect(installmentStatus({ amountDue: 100, amountPaid: 40, lateFee: 0, dueDate: d('2026-02-01') }, today)).toBe('OVERDUE');
    expect(installmentStatus({ amountDue: 100, amountPaid: 40, lateFee: 0, dueDate: d('2026-04-01') }, today)).toBe('PARTIAL');
    expect(installmentStatus({ amountDue: 100, amountPaid: 0, lateFee: 0, dueDate: d('2026-04-01') }, today)).toBe('PENDING');
    expect(installmentStatus({ amountDue: 0, amountPaid: 0, lateFee: 0, dueDate: d('2026-01-01') }, today)).toBe('PAID');
  });
});

describe('reverseAllocations', () => {
  it('subtracts allocations and recomputes status', () => {
    const insts = mk();
    insts[1].amountPaid = 100;
    expect(reverseAllocations(insts, [{ installmentId: 'b', amount: 100 }], today)).toEqual([{ id: 'b', amountPaid: 0, status: 'OVERDUE' }]);
  });
});
