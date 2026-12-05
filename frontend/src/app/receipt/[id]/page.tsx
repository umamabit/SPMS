'use client';

import { Download, Printer } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, use } from 'react';
import { Button, ErrorNote, Spinner } from '@/components/ui';
import { formatDate, formatDateTime, formatPKR, MODE_LABEL, plotSize } from '@/lib/format';
import type { Receipt } from '@/lib/types';
import { useApi } from '@/lib/use-api';

function ReceiptView({ id }: { id: string }) {
  const sp = useSearchParams();
  const { data: r, error, loading } = useApi<Receipt>(`/payments/${id}`);
  if (loading && !r) return <Spinner />;
  if (error || !r) return <ErrorNote message={error ?? 'Receipt not found'} />;
  const b = r.booking;
  const reversal = r.amount < 0;

  return (
    <>
      <div className="no-print mx-auto mb-4 flex max-w-[210mm] flex-wrap items-center gap-2">
        {sp.get('new') && <p className="mr-auto rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800">Payment recorded. Print a copy for the customer.</p>}
        <Button onClick={() => window.print()}>
          <Printer className="h-4 w-4" /> Print receipt
        </Button>
        <a href={`/api/payments/${r.id}/pdf`} target="_blank" rel="noreferrer">
          <Button variant="secondary">
            <Download className="h-4 w-4" /> PDF
          </Button>
        </a>
        <Link href="/cashier">
          <Button variant="secondary">Next customer</Button>
        </Link>
      </div>

      <article className="mx-auto max-w-[210mm] bg-white p-10 text-sm text-slate-900 shadow-sm print:p-0 print:shadow-none">
        <header className="flex items-start justify-between border-b-2 border-pine pb-4">
          <div>
            <p className="font-display text-2xl text-pine">{r.society.name}</p>
            <p className="text-xs text-slate-600">{[r.society.address, r.society.city].filter(Boolean).join(', ')}</p>
            <p className="text-xs text-slate-600">{[r.society.phone, r.society.email].filter(Boolean).join(', ')}</p>
          </div>
          <div className="text-right">
            <p className="text-lg font-semibold">{reversal ? 'Payment reversal' : 'Payment receipt'}</p>
            <p className="num">{r.receiptNo}</p>
          </div>
        </header>

        {r.isReversed && <p className="mt-4 rounded border border-red-300 bg-red-50 px-3 py-2 text-red-800">This payment was reversed by entry {r.reversedBy}.</p>}

        <dl className="mt-6 grid grid-cols-[150px_1fr] gap-y-1.5">
          <dt className="text-slate-500">Date received</dt>
          <dd>{formatDate(r.paidAt)}</dd>
          <dt className="text-slate-500">Received from</dt>
          <dd>
            {b.customer.fullName}, CNIC {b.customer.cnic}
          </dd>
          <dt className="text-slate-500">Booking</dt>
          <dd>{b.bookingNo}</dd>
          <dt className="text-slate-500">Plot</dt>
          <dd>
            {b.plot.plotNumber}, {plotSize(b.plot.size, b.plot.sizeUnit)}, {b.plot.block.phase.name} Block {b.plot.block.name}
          </dd>
          <dt className="text-slate-500">Payment mode</dt>
          <dd>
            {MODE_LABEL[r.mode]}
            {r.reference && `, ref. ${r.reference}`}
          </dd>
          {r.reversalOf && (
            <>
              <dt className="text-slate-500">Reverses receipt</dt>
              <dd>{r.reversalOf}</dd>
            </>
          )}
          {r.notes && (
            <>
              <dt className="text-slate-500">Notes</dt>
              <dd>{r.notes}</dd>
            </>
          )}
        </dl>

        <div className="num mt-6 flex items-baseline justify-between rounded-md bg-pine-50 px-5 py-4">
          <span className="text-slate-700">Amount</span>
          <span className="text-2xl font-semibold text-pine">{formatPKR(r.amount)}</span>
        </div>

        <table className="mt-6 w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-slate-300 text-xs text-slate-500">
              <th className="py-1.5 font-medium">Applied to</th>
              <th className="py-1.5 font-medium">Due date</th>
              <th className="py-1.5 text-right font-medium">Amount</th>
            </tr>
          </thead>
          <tbody>
            {r.allocations.map((a, i) => (
              <tr key={i} className="border-b border-slate-100">
                <td className="py-1.5">{a.label}</td>
                <td className="py-1.5">{formatDate(a.dueDate)}</td>
                <td className="num py-1.5 text-right">{formatPKR(a.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <dl className="num ml-auto mt-6 grid max-w-xs grid-cols-[1fr_auto] gap-y-1">
          <dt className="text-slate-500">Net price</dt>
          <dd className="text-right">{formatPKR(r.summary.netAmount)}</dd>
          <dt className="text-slate-500">Paid to date</dt>
          <dd className="text-right">{formatPKR(r.summary.totalPaid)}</dd>
          <dt className="font-medium">Balance remaining</dt>
          <dd className="text-right font-semibold">{formatPKR(r.summary.remaining)}</dd>
          {r.summary.nextDue && (
            <>
              <dt className="text-slate-500">Next due</dt>
              <dd className="text-right">
                {formatPKR(r.summary.nextDue.amount)} on {formatDate(r.summary.nextDue.dueDate)}
              </dd>
            </>
          )}
        </dl>

        <footer className="mt-16 flex items-end justify-between text-xs text-slate-500">
          <div>
            <p>Received by {r.collectedBy}</p>
            <p>Entered {formatDateTime(r.createdAt)}</p>
          </div>
          <div className="w-48 border-t border-slate-500 pt-1 text-center">Authorised signature</div>
        </footer>
      </article>
    </>
  );
}

export default function ReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <main className="min-h-screen bg-slate-100 px-4 py-6 print:bg-white print:p-0">
      <Suspense>
        <ReceiptView id={id} />
      </Suspense>
    </main>
  );
}
