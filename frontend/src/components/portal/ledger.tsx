'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button, ErrorNote, Field, Input, Select, StatusBadge, Table, Td, Textarea, Th } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { formatDate, formatDateTime, formatPKR, isoDay, MODE_LABEL, num } from '@/lib/format';
import type { Installment, Payment, PaymentMode, Receipt, Summary } from '@/lib/types';

export function SummaryStrip({ s }: { s: Summary }) {
  const items: [string, string, string?][] = [
    ['Net price', formatPKR(s.netAmount)],
    ['Paid so far', formatPKR(s.totalPaid)],
    ['Remaining', formatPKR(s.remaining)],
    ['Overdue', formatPKR(s.overdueAmount), s.overdueAmount > 0 ? 'text-red-700' : undefined],
  ];
  return (
    <dl className="num grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-slate-200 bg-slate-200 sm:grid-cols-4">
      {items.map(([k, v, c]) => (
        <div key={k} className="bg-white px-4 py-3">
          <dt className="text-xs text-slate-500">{k}</dt>
          <dd className={`mt-0.5 text-lg font-semibold ${c ?? 'text-slate-900'}`}>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function InstallmentTable({ rows, action }: { rows: Installment[]; action?: (i: Installment) => React.ReactNode }) {
  return (
    <Table>
      <thead>
        <tr>
          <Th>Installment</Th>
          <Th>Due date</Th>
          <Th className="text-right">Amount</Th>
          <Th className="text-right">Late fee</Th>
          <Th className="text-right">Paid</Th>
          <Th className="text-right">Balance</Th>
          <Th>Status</Th>
          {action && <Th />}
        </tr>
      </thead>
      <tbody>
        {rows.map((i) => (
          <tr key={i.id} className={i.status === 'OVERDUE' ? 'bg-red-50/40' : undefined}>
            <Td>{i.label}</Td>
            <Td className="whitespace-nowrap">
              {formatDate(i.dueDate)}
              {i.daysOverdue > 0 && <span className="ml-2 text-xs text-red-700">{i.daysOverdue} days late</span>}
            </Td>
            <Td className="num whitespace-nowrap text-right">{formatPKR(i.amountDue)}</Td>
            <Td className="num whitespace-nowrap text-right">{i.lateFee ? formatPKR(i.lateFee) : ''}</Td>
            <Td className="num whitespace-nowrap text-right">{i.amountPaid ? formatPKR(i.amountPaid) : ''}</Td>
            <Td className="num whitespace-nowrap text-right font-medium">{i.balance > 0 ? formatPKR(i.balance) : ''}</Td>
            <Td>
              <StatusBadge status={i.status} />
            </Td>
            {action && <Td className="text-right">{action(i)}</Td>}
          </tr>
        ))}
      </tbody>
    </Table>
  );
}

export function PaymentHistory({ payments, onReverse }: { payments: Payment[]; onReverse?: (p: Payment) => void }) {
  if (!payments.length) return <p className="p-4 text-sm text-slate-500">No payments recorded yet.</p>;
  return (
    <Table>
      <thead>
        <tr>
          <Th>Receipt</Th>
          <Th>Date</Th>
          <Th>Mode</Th>
          <Th>Reference</Th>
          <Th>Received by</Th>
          <Th className="text-right">Amount</Th>
          <Th />
        </tr>
      </thead>
      <tbody>
        {payments.map((p) => (
          <tr key={p.id} className={p.isReversed ? 'text-slate-400 line-through decoration-slate-300' : undefined}>
            <Td>
              <Link href={`/receipt/${p.id}`} className="text-pine no-underline hover:underline">
                {p.receiptNo}
              </Link>
            </Td>
            <Td className="whitespace-nowrap">{formatDate(p.paidAt)}</Td>
            <Td>{MODE_LABEL[p.mode]}</Td>
            <Td>{p.reference}</Td>
            <Td>{p.collectedBy?.name}</Td>
            <Td className={`num text-right font-medium ${num(p.amount) < 0 ? 'text-red-700' : ''}`}>{formatPKR(p.amount)}</Td>
            <Td className="text-right">
              {onReverse && !p.isReversed && !p.reversalOfId && num(p.amount) > 0 && (
                <button onClick={() => onReverse(p)} className="text-sm text-red-700 no-underline hover:underline">
                  Reverse
                </button>
              )}
            </Td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}

const NEEDS_REF: PaymentMode[] = ['BANK_TRANSFER', 'CHEQUE', 'ONLINE'];

/** Cashier/admin payment entry. On success navigates to the printable receipt. */
export function RecordPaymentForm({ bookingId, summary }: { bookingId: string; summary: Summary }) {
  const router = useRouter();
  const [amount, setAmount] = useState(summary.nextDue ? String(summary.overdueAmount > summary.nextDue.amount ? summary.overdueAmount : summary.nextDue.amount) : '');
  const [mode, setMode] = useState<PaymentMode>('CASH');
  const [reference, setReference] = useState('');
  const [paidAt, setPaidAt] = useState(isoDay());
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const value = Number(amount);
  const tooMuch = value > summary.remaining;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const r = await api<Receipt>('/payments', {
        body: { bookingId, amount: value, mode, reference: reference || undefined, notes: notes || undefined, paidAt: paidAt === isoDay() ? undefined : paidAt },
      });
      toast.success(`Payment recorded, receipt ${r.receiptNo}`);
      router.push(`/receipt/${r.id}?new=1`);
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  }

  const quick = [
    summary.nextDue && { label: 'Next installment', value: summary.nextDue.amount },
    summary.overdueAmount > 0 && summary.overdueAmount !== summary.nextDue?.amount && { label: 'All overdue', value: summary.overdueAmount },
    { label: 'Full balance', value: summary.remaining },
  ].filter(Boolean) as { label: string; value: number }[];

  return (
    <form onSubmit={submit} className="space-y-4">
      {error && <ErrorNote message={error} />}
      <Field label="Amount received (Rs)" error={tooMuch ? `More than the remaining balance of ${formatPKR(summary.remaining)}` : undefined}>
        <Input type="number" required min="1" step="0.01" max={summary.remaining} value={amount} onChange={(e) => setAmount(e.target.value)} className="num h-12 text-lg font-semibold" autoFocus />
      </Field>
      <div className="flex flex-wrap gap-2">
        {quick.map((q) => (
          <button key={q.label} type="button" onClick={() => setAmount(String(q.value))} className="rounded-md border border-slate-200 px-2.5 py-1 text-xs text-slate-700 hover:border-pine hover:text-pine">
            {q.label}: <span className="num">{formatPKR(q.value)}</span>
          </button>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Payment mode">
          <Select value={mode} onChange={(e) => setMode(e.target.value as PaymentMode)}>
            {Object.entries(MODE_LABEL).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={mode === 'CHEQUE' ? 'Cheque number' : 'Reference number'} hint={NEEDS_REF.includes(mode) ? 'Required' : 'Optional for cash'}>
          <Input value={reference} required={NEEDS_REF.includes(mode)} onChange={(e) => setReference(e.target.value)} />
        </Field>
        <Field label="Date received">
          <Input type="date" max={isoDay()} value={paidAt} onChange={(e) => setPaidAt(e.target.value)} />
        </Field>
      </div>
      <Field label="Notes (optional)">
        <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} className="min-h-[60px]" />
      </Field>
      <Button type="submit" size="lg" className="w-full" loading={saving} disabled={!value || tooMuch}>
        Record payment and print receipt
      </Button>
      <p className="text-xs text-slate-500">Recorded payments cannot be edited or deleted. Mistakes are corrected by an administrator with a reversal.</p>
    </form>
  );
}

export function ReverseForm({ payment, onDone }: { payment: Payment; onDone: () => void }) {
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const r = await api<Receipt>(`/payments/${payment.id}/reverse`, { body: { reason } });
      toast.success(`Reversed with entry ${r.receiptNo}`);
      onDone();
    } catch (err) {
      toast.error(errorMessage(err));
      setSaving(false);
    }
  }
  return (
    <form onSubmit={submit} className="space-y-4 text-sm">
      <p className="text-slate-700">
        This adds a reversal entry of <strong className="num">{formatPKR(-num(payment.amount))}</strong> against receipt {payment.receiptNo} ({formatDateTime(payment.paidAt)}) and puts the amount back on the
        installments it paid. The original receipt stays on record.
      </p>
      <Field label="Reason" hint="For example: cheque bounced, entered against the wrong booking">
        <Textarea required minLength={3} value={reason} onChange={(e) => setReason(e.target.value)} />
      </Field>
      <div className="flex justify-end">
        <Button type="submit" variant="danger" loading={saving}>
          Reverse payment
        </Button>
      </div>
    </form>
  );
}
