import { generateSchedule, addMonthsClamped, validateCustomSchedule } from './schedule';

const d = (s: string) => new Date(s + 'T00:00:00Z');
const sum = (r: { amountDue: number }[]) => r.reduce((a, x) => a + x.amountDue, 0);

describe('generateSchedule', () => {
  it('FULL → single row for net amount', () => {
    const r = generateSchedule({ netAmount: 5000000, paymentType: 'FULL', downPayment: 0, installmentCount: 0, frequency: 'MONTHLY', startDate: d('2026-01-10') });
    expect(r).toEqual([{ number: 0, label: 'Full Payment', dueDate: d('2026-01-10'), amountDue: 5000000 }]);
  });

  it('installments sum exactly to net with remainder on last row', () => {
    const r = generateSchedule({ netAmount: 1000000, paymentType: 'INSTALLMENT', downPayment: 200000, installmentCount: 3, frequency: 'MONTHLY', startDate: d('2026-01-10') });
    expect(r.map((x) => x.amountDue)).toEqual([200000, 266666, 266666, 266668]);
    expect(sum(r)).toBe(1000000);
    expect(r[1].dueDate).toEqual(d('2026-02-10'));
  });

  it('quarterly spacing', () => {
    const r = generateSchedule({ netAmount: 900, paymentType: 'INSTALLMENT', downPayment: 0, installmentCount: 3, frequency: 'QUARTERLY', startDate: d('2026-01-15') });
    expect(r.map((x) => x.dueDate)).toEqual([d('2026-01-15'), d('2026-04-15'), d('2026-07-15'), d('2026-10-15')]);
  });

  it('zero down payment still emits a 0-amount Down Payment row', () => {
    const r = generateSchedule({ netAmount: 900, paymentType: 'INSTALLMENT', downPayment: 0, installmentCount: 3, frequency: 'MONTHLY', startDate: d('2026-01-15') });
    expect(r[0]).toMatchObject({ number: 0, amountDue: 0 });
    expect(sum(r)).toBe(900);
  });

  it('end-of-month start date never skips a month', () => {
    const r = generateSchedule({ netAmount: 400, paymentType: 'INSTALLMENT', downPayment: 100, installmentCount: 3, frequency: 'MONTHLY', startDate: d('2026-01-31') });
    expect(r.map((x) => x.dueDate)).toEqual([d('2026-01-31'), d('2026-02-28'), d('2026-03-31'), d('2026-04-30')]);
  });

  it('rejects invalid input', () => {
    const base = { netAmount: 1000, paymentType: 'INSTALLMENT' as const, downPayment: 0, installmentCount: 2, frequency: 'MONTHLY' as const, startDate: d('2026-01-01') };
    expect(() => generateSchedule({ ...base, downPayment: 1000 })).toThrow();
    expect(() => generateSchedule({ ...base, installmentCount: 0 })).toThrow();
    expect(() => generateSchedule({ ...base, installmentCount: 241 })).toThrow();
    expect(() => generateSchedule({ ...base, netAmount: 0 })).toThrow();
  });
});

describe('addMonthsClamped', () => {
  it('clamps to month end', () => {
    expect(addMonthsClamped(d('2026-01-31'), 1)).toEqual(d('2026-02-28'));
    expect(addMonthsClamped(d('2026-01-31'), 2)).toEqual(d('2026-03-31'));
    expect(addMonthsClamped(d('2027-12-30'), 2)).toEqual(d('2028-02-29'));
  });
});

describe('validateCustomSchedule', () => {
  it('accepts matching sum, rejects mismatch/non-positive/descending dates', () => {
    expect(() => validateCustomSchedule([{ dueDate: d('2026-01-01'), amountDue: 500 }, { dueDate: d('2026-02-01'), amountDue: 500 }], 1000)).not.toThrow();
    expect(() => validateCustomSchedule([{ dueDate: d('2026-01-01'), amountDue: 400 }], 1000)).toThrow(/sum/i);
    expect(() => validateCustomSchedule([{ dueDate: d('2026-01-01'), amountDue: 0 }, { dueDate: d('2026-02-01'), amountDue: 1000 }], 1000)).toThrow();
    expect(() => validateCustomSchedule([{ dueDate: d('2026-02-01'), amountDue: 500 }, { dueDate: d('2026-01-01'), amountDue: 500 }], 1000)).toThrow(/date/i);
  });
});

describe('generateSchedule with paisa in the net amount (review #4)', () => {
  it('rows sum exactly to a fractional net amount', () => {
    const r = generateSchedule({ netAmount: 999999.6, paymentType: 'INSTALLMENT', downPayment: 200000, installmentCount: 3, frequency: 'MONTHLY', startDate: d('2026-01-10') });
    expect(Math.round(sum(r) * 100)).toBe(99999960);
    expect(r.slice(1, 3).every((x) => Number.isInteger(x.amountDue))).toBe(true);
  });
  it('FULL plan keeps paisa', () => {
    const r = generateSchedule({ netAmount: 1500.5, paymentType: 'FULL', downPayment: 0, installmentCount: 0, frequency: 'MONTHLY', startDate: d('2026-01-10') });
    expect(r[0].amountDue).toBe(1500.5);
  });
});
