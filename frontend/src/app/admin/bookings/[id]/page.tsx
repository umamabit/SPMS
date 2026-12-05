'use client';

import { FileText, Printer, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { use, useState } from 'react';
import { toast } from 'sonner';
import { InstallmentTable, PaymentHistory, RecordPaymentForm, ReverseForm, SummaryStrip } from '@/components/portal/ledger';
import { Badge, Button, ComingSoon, Dl, ErrorNote, Field, Input, Modal, PageHeader, Panel, SoonButton, Spinner, StatusBadge, Table, Td, Textarea, Th } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { formatDate, formatPKR, num, plotSize } from '@/lib/format';
import type { Booking, Payment } from '@/lib/types';
import { useApi } from '@/lib/use-api';

export default function BookingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: b, error, loading, reload } = useApi<Booking>(`/bookings/${id}`);
  const [reversing, setReversing] = useState<Payment | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [rescheduling, setRescheduling] = useState(false);
  const [collecting, setCollecting] = useState(false);

  if (loading && !b) return <Spinner />;
  if (error || !b) return <ErrorNote message={error ?? 'Booking not found'} />;
  const s = b.summary!;
  const active = b.status === 'ACTIVE';

  async function lateFee(installmentId: string) {
    try {
      await api(`/installments/${installmentId}/late-fee`, { method: 'POST' });
      toast.success('Late fee added');
      reload();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  return (
    <>
      <PageHeader
        title={`Booking ${b.bookingNo}`}
        description={`${b.customer.fullName}, plot ${b.plot.plotNumber}`}
        actions={
          <>
            <Link href={`/admin/bookings/${b.id}/letter`}>
              <Button variant="secondary">
                <Printer className="h-4 w-4" /> Allotment letter
              </Button>
            </Link>
            {active && (
              <>
                <Button variant="secondary" onClick={() => setRescheduling(true)}>
                  Reschedule
                </Button>
                <Button variant="secondary" onClick={() => setCancelling(true)} className="text-red-700">
                  Cancel booking
                </Button>
                <Button onClick={() => setCollecting(true)}>Record payment</Button>
              </>
            )}
          </>
        }
      />
      {b.status === 'CANCELLED' && <p className="mb-4 rounded-md bg-slate-100 px-4 py-3 text-sm text-slate-700">Cancelled: {b.cancelReason}. The plot has been released.</p>}
      {b.status === 'PAID' && <p className="mb-4 rounded-md bg-emerald-50 px-4 py-3 text-sm text-emerald-800">Paid in full. Plot {b.plot.plotNumber} is marked sold.</p>}
      <SummaryStrip s={s} />

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Panel title="Booking">
          <Dl
            items={[
              ['Status', <StatusBadge key="s" status={b.status} />],
              ['Plan', b.paymentType === 'FULL' ? 'Full payment' : `${formatPKR(b.downPayment)} down, ${b.installmentCount} ${b.frequency === 'QUARTERLY' ? 'quarterly' : 'monthly'} installments`],
              ['Plot price', formatPKR(b.totalAmount)],
              ['Discount', num(b.discount) ? formatPKR(b.discount) : 'None'],
              ['Booked on', formatDate(b.createdAt)],
              ['Booked by', b.createdBy?.name],
              ...(b.isCustomPlan ? ([['Custom plan', <span key="c">{b.customPlanNote}</span>]] as [string, React.ReactNode][]) : []),
            ]}
          />
        </Panel>
        <Panel title="Customer" actions={<Link href={`/admin/customers/${b.customer.id}`} className="text-sm text-pine hover:underline">Open</Link>}>
          <Dl
            items={[
              ['Name', b.customer.fullName],
              ['CNIC', b.customer.cnic],
              ['Phone', b.customer.phone],
              ['Address', b.customer.address],
              ['Nominee', b.customer.nomineeName ? `${b.customer.nomineeName} (${b.customer.nomineeRelation ?? ''})` : undefined],
            ]}
          />
        </Panel>
        <Panel title="Plot">
          <Dl
            items={[
              ['Plot', b.plot.plotNumber],
              ['Location', `${b.plot.block.phase.name}, Block ${b.plot.block.name}`],
              ['Size', plotSize(b.plot.size, b.plot.sizeUnit)],
              ['Category', b.plot.category === 'COMMERCIAL' ? 'Commercial' : 'Residential'],
              ['Plot status', <StatusBadge key="p" status={b.plot.status} />],
            ]}
          />
        </Panel>
      </div>

      <Panel title="Installments" className="mt-4" padded={false} actions={s.overdueCount > 0 ? <Badge tone="red">{s.overdueCount} overdue</Badge> : undefined}>
        <InstallmentTable
          rows={b.installments!}
          action={(i) =>
            active && i.status === 'OVERDUE' && !i.lateFee ? (
              <button onClick={() => lateFee(i.id)} className="whitespace-nowrap text-xs text-pine hover:underline">
                Add late fee
              </button>
            ) : null
          }
        />
      </Panel>
      <Panel title="Payments" className="mt-4" padded={false}>
        <PaymentHistory payments={b.payments!} onReverse={setReversing} />
      </Panel>
      <Panel title="Documents" className="mt-4" actions={<ComingSoon />}>
        <p className="mb-3 text-sm text-slate-600">
          The <Link href={`/admin/bookings/${b.id}/letter`} className="text-pine hover:underline">booking confirmation and allotment letter</Link> is available now. Legal documents below are planned for a later release; prepare them outside the system until then.
        </p>
        <div className="flex flex-wrap gap-2">
          {['Final allotment certificate', 'No objection certificate (NOC)', 'Transfer deed', 'Possession letter'].map((d) => (
            <SoonButton key={d} size="sm" note={`${d}: generating legal documents is coming soon`}>
              <FileText className="h-4 w-4" /> {d}
            </SoonButton>
          ))}
        </div>
      </Panel>

      <Modal open={collecting} onClose={() => setCollecting(false)} title={`Record payment for ${b.bookingNo}`}>
        {collecting && <RecordPaymentForm bookingId={b.id} summary={s} />}
      </Modal>
      <Modal open={!!reversing} onClose={() => setReversing(null)} title={`Reverse receipt ${reversing?.receiptNo ?? ''}`}>
        {reversing && (
          <ReverseForm
            payment={reversing}
            onDone={() => {
              setReversing(null);
              reload();
            }}
          />
        )}
      </Modal>
      <Modal open={cancelling} onClose={() => setCancelling(false)} title={`Cancel booking ${b.bookingNo}`}>
        {cancelling && (
          <CancelForm
            booking={b}
            onDone={() => {
              setCancelling(false);
              reload();
            }}
          />
        )}
      </Modal>
      <Modal open={rescheduling} onClose={() => setRescheduling(false)} title="Reschedule unpaid installments" wide>
        {rescheduling && (
          <RescheduleForm
            booking={b}
            onDone={() => {
              setRescheduling(false);
              reload();
            }}
          />
        )}
      </Modal>
    </>
  );
}

function CancelForm({ booking, onDone }: { booking: Booking; onDone: () => void }) {
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api(`/bookings/${booking.id}/cancel`, { body: { reason } });
      toast.success(`Booking ${booking.bookingNo} cancelled, plot ${booking.plot.plotNumber} is available again`);
      onDone();
    } catch (err) {
      toast.error(errorMessage(err));
      setSaving(false);
    }
  }
  const paid = booking.summary!.totalPaid;
  return (
    <form onSubmit={submit} className="space-y-4 text-sm">
      <p className="text-slate-700">
        Plot {booking.plot.plotNumber} goes back on sale. Payment history is kept.
        {paid > 0 && <> The customer has paid <strong className="num">{formatPKR(paid)}</strong>; record any refund by reversing those payments.</>}
      </p>
      <Field label="Reason">
        <Textarea required minLength={3} value={reason} onChange={(e) => setReason(e.target.value)} />
      </Field>
      <div className="flex justify-end">
        <Button type="submit" variant="danger" loading={saving}>
          Cancel booking
        </Button>
      </div>
    </form>
  );
}

function RescheduleForm({ booking, onDone }: { booking: Booking; onDone: () => void }) {
  // Must mirror the server: rows touched by a payment, reversal or late fee stay as they are.
  const locked = booking.installments!.filter((i) => i.locked);
  const lockedTotal = locked.reduce((s, i) => s + i.amountDue, 0);
  const target = num(booking.netAmount) - lockedTotal;
  const [rows, setRows] = useState(booking.installments!.filter((i) => !i.locked && i.amountDue > 0).map((i) => ({ label: i.label, dueDate: i.dueDate.slice(0, 10), amountDue: String(i.amountDue) })));
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const sum = rows.reduce((s, r) => s + (+r.amountDue || 0), 0);
  const ok = Math.round(sum * 100) === Math.round(target * 100);
  const upd = (i: number, k: 'label' | 'dueDate' | 'amountDue', v: string) => setRows(rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api(`/bookings/${booking.id}/schedule`, { method: 'PUT', body: { rows: rows.map((r) => ({ ...r, amountDue: +r.amountDue })), note } });
      toast.success('Schedule updated');
      onDone();
    } catch (err) {
      toast.error(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4 text-sm">
      <p className="text-slate-600">
        {locked.length} installment{locked.length === 1 ? '' : 's'} with payments or late fees stay as they are. Rearrange the remaining {formatPKR(target)} below.
      </p>
      <Table>
        <thead>
          <tr>
            <Th>Label</Th>
            <Th>Due date</Th>
            <Th className="text-right">Amount</Th>
            <Th />
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              <Td><Input className="h-8" value={r.label} onChange={(e) => upd(i, 'label', e.target.value)} aria-label="Label" /></Td>
              <Td><Input className="h-8" type="date" value={r.dueDate} onChange={(e) => upd(i, 'dueDate', e.target.value)} aria-label="Due date" /></Td>
              <Td><Input className="h-8 text-right" type="number" value={r.amountDue} onChange={(e) => upd(i, 'amountDue', e.target.value)} aria-label="Amount" /></Td>
              <Td>
                <button type="button" onClick={() => setRows(rows.filter((_, j) => j !== i))} className="p-1 text-slate-400 hover:text-red-700" aria-label="Remove row">
                  <Trash2 className="h-4 w-4" />
                </button>
              </Td>
            </tr>
          ))}
        </tbody>
      </Table>
      <div className="flex items-center justify-between">
        <Button type="button" size="sm" variant="secondary" onClick={() => setRows([...rows, { label: `Installment ${locked.length + rows.length}`, dueDate: rows[rows.length - 1]?.dueDate ?? '', amountDue: '0' }])}>
          Add row
        </Button>
        <span className={`num ${ok ? 'text-emerald-700' : 'text-red-700'}`}>
          {formatPKR(sum)} of {formatPKR(target)}
        </span>
      </div>
      <Field label="Reason" hint="Recorded in the audit log">
        <Textarea required minLength={3} value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
      <div className="flex justify-end">
        <Button type="submit" disabled={!ok || rows.length === 0} loading={saving}>
          Save new schedule
        </Button>
      </div>
    </form>
  );
}
