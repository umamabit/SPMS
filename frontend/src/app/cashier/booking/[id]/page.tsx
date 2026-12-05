'use client';

import Link from 'next/link';
import { use } from 'react';
import { InstallmentTable, PaymentHistory, RecordPaymentForm, SummaryStrip } from '@/components/portal/ledger';
import { ErrorNote, Panel, Spinner } from '@/components/ui';
import { formatDate, formatPKR, plotSize } from '@/lib/format';
import type { Booking } from '@/lib/types';
import { useApi } from '@/lib/use-api';

export default function CashierBookingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: b, error, loading } = useApi<Booking>(`/bookings/${id}`);
  if (loading && !b) return <Spinner />;
  if (error || !b) return <ErrorNote message={error ?? 'Booking not found'} />;
  const s = b.summary!;
  const unpaid = b.installments!.filter((i) => i.balance > 0);

  return (
    <>
      <Link href="/cashier" className="text-sm text-pine hover:underline">
        New search
      </Link>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">{b.customer.fullName}</h1>
          <p className="text-sm text-slate-500">
            CNIC {b.customer.cnic}. Plot {b.plot.plotNumber}, {plotSize(b.plot.size, b.plot.sizeUnit)}, {b.plot.block.phase.name} Block {b.plot.block.name}. Booking {b.bookingNo}
          </p>
        </div>
      </div>
      <div className="mt-4">
        <SummaryStrip s={s} />
      </div>

      {b.status === 'ACTIVE' ? (
        <div className="mt-4 space-y-4">
          <Panel title="Record payment">
            {s.nextDue && (
              <p className="mb-4 rounded-md bg-slate-50 px-3 py-2 text-sm">
                Next due: <strong className="num">{formatPKR(s.nextDue.amount)}</strong> ({s.nextDue.label}, {formatDate(s.nextDue.dueDate)})
              </p>
            )}
            <RecordPaymentForm bookingId={b.id} summary={s} />
          </Panel>
          <Panel title="Unpaid installments" padded={false}>
            <InstallmentTable rows={unpaid} />
          </Panel>
        </div>
      ) : (
        <p className="mt-4 rounded-md bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{b.status === 'PAID' ? 'This booking is paid in full. No payment is due.' : 'This booking is cancelled.'}</p>
      )}

      <Panel title="Payment history" className="mt-4" padded={false}>
        <PaymentHistory payments={b.payments!} />
      </Panel>
    </>
  );
}
