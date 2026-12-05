export interface ScheduleInput {
  netAmount: number;
  paymentType: 'FULL' | 'INSTALLMENT';
  downPayment: number;
  installmentCount: number;
  frequency: 'MONTHLY' | 'QUARTERLY';
  startDate: Date;
}

export interface ScheduleRow {
  number: number;
  label: string;
  dueDate: Date;
  amountDue: number;
}

/** Add months to a UTC date, clamping the day to the target month's last day (Jan 31 + 1 → Feb 28). */
export function addMonthsClamped(d: Date, months: number): Date {
  const y = d.getUTCFullYear(), m = d.getUTCMonth() + months, day = d.getUTCDate();
  const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m, Math.min(day, last)));
}

/**
 * Build a payment schedule.
 * Due dates are computed from the start date (not chained), so month-end clamping never drifts.
 */
export function generateSchedule(i: ScheduleInput): ScheduleRow[] {
  // Integer paisa throughout. Regular installments are whole rupees; the last row absorbs
  // every remainder (rupees and paisa) so the rows always sum exactly to the net amount.
  const netP = Math.round(i.netAmount * 100);
  if (!(netP > 0)) throw new Error('Net amount must be greater than 0');
  if (i.paymentType === 'FULL') return [{ number: 0, label: 'Full Payment', dueDate: i.startDate, amountDue: netP / 100 }];

  const downP = Math.round(i.downPayment * 100), n = i.installmentCount;
  if (downP < 0 || downP >= netP) throw new Error('Down payment must be between 0 and the net amount');
  if (!Number.isInteger(n) || n < 1 || n > 240) throw new Error('Installment count must be between 1 and 240');

  const step = i.frequency === 'QUARTERLY' ? 3 : 1, restP = netP - downP, eachP = Math.floor(restP / n / 100) * 100;
  const rows: ScheduleRow[] = [{ number: 0, label: 'Down Payment', dueDate: i.startDate, amountDue: downP / 100 }];
  for (let k = 1; k <= n; k++) {
    rows.push({ number: k, label: `Installment ${k}`, dueDate: addMonthsClamped(i.startDate, k * step), amountDue: (k === n ? restP - eachP * (n - 1) : eachP) / 100 });
  }
  return rows;
}

/** Validate an admin-supplied schedule. Throws with a human-readable message. */
export function validateCustomSchedule(rows: { dueDate: Date; amountDue: number }[], netAmount: number): void {
  if (!rows.length) throw new Error('Schedule must have at least one row');
  if (rows.some((r) => !(r.amountDue > 0))) throw new Error('Every amount must be greater than 0');
  for (let k = 1; k < rows.length; k++) if (rows[k].dueDate < rows[k - 1].dueDate) throw new Error('Due dates must be in ascending order');
  const s = rows.reduce((a, r) => a + Math.round(r.amountDue * 100), 0);
  if (s !== Math.round(netAmount * 100)) throw new Error(`Schedule sum ${s / 100} does not equal the amount to schedule (${netAmount})`);
}
