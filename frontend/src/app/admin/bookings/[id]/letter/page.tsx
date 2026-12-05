'use client';

import { Printer } from 'lucide-react';
import Link from 'next/link';
import { use } from 'react';
import { Button, ErrorNote, Spinner } from '@/components/ui';
import { formatDate, formatPKR, num, plotSize } from '@/lib/format';
import type { Booking, Society } from '@/lib/types';
import { useApi } from '@/lib/use-api';

/** Basic booking confirmation / allotment letter (PRD 7.3, v1). Print-optimised A4. */
export default function LetterPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const booking = useApi<Booking>(`/bookings/${id}`);
  const society = useApi<Society>('/settings');
  if (booking.loading || society.loading) return <Spinner />;
  if (!booking.data || !society.data) return <ErrorNote message={booking.error ?? society.error ?? 'Not found'} />;
  const b = booking.data, s = society.data;

  return (
    <>
      <div className="no-print mb-4 flex gap-2">
        <Button onClick={() => window.print()}>
          <Printer className="h-4 w-4" /> Print
        </Button>
        <Link href={`/admin/bookings/${b.id}`}>
          <Button variant="secondary">Back to booking</Button>
        </Link>
      </div>
      <article className="mx-auto max-w-[210mm] bg-white p-10 text-[13px] leading-relaxed text-slate-900 shadow-sm print:p-0 print:shadow-none">
        <header className="border-b-2 border-pine pb-4">
          <p className="font-display text-2xl text-pine">{s.name}</p>
          <p className="text-xs text-slate-600">{[s.address, s.city, s.phone, s.email].filter(Boolean).join(', ')}</p>
        </header>
        <div className="mt-6 flex justify-between">
          <p>Ref: {b.bookingNo}</p>
          <p>Date: {formatDate(b.createdAt)}</p>
        </div>
        <h1 className="mt-6 text-center text-lg font-semibold underline">Booking Confirmation and Provisional Allotment</h1>
        <p className="mt-6">
          This is to confirm that the plot described below has been booked in the name of <strong>{b.customer.fullName}</strong>, holder of CNIC <strong>{b.customer.cnic}</strong>, resident of {b.customer.address ?? 'address on file'}, subject to the terms of payment and the rules and regulations of {s.name}.
        </p>
        <table className="mt-6 w-full border-collapse text-left">
          <tbody>
            {[
              ['Plot number', b.plot.plotNumber],
              ['Phase / Block', `${b.plot.block.phase.name}, Block ${b.plot.block.name}`],
              ['Size', plotSize(b.plot.size, b.plot.sizeUnit)],
              ['Category', b.plot.category === 'COMMERCIAL' ? 'Commercial' : 'Residential'],
              ['Total price', formatPKR(b.totalAmount)],
              ['Discount', num(b.discount) ? formatPKR(b.discount) : 'Nil'],
              ['Net price payable', formatPKR(b.netAmount)],
              ['Payment plan', b.paymentType === 'FULL' ? 'Full payment' : `Down payment ${formatPKR(b.downPayment)} and ${b.installmentCount} ${b.frequency === 'QUARTERLY' ? 'quarterly' : 'monthly'} installments`],
              ['Nominee', b.customer.nomineeName ? `${b.customer.nomineeName} (${b.customer.nomineeRelation ?? ''})` : 'Not nominated'],
            ].map(([k, v]) => (
              <tr key={k}>
                <th className="w-48 border border-slate-300 bg-slate-50 px-3 py-1.5 font-medium">{k}</th>
                <td className="border border-slate-300 px-3 py-1.5">{v}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {b.paymentType === 'INSTALLMENT' && (
          <>
            <h2 className="mt-6 font-semibold">Payment schedule</h2>
            <table className="mt-2 w-full border-collapse text-left text-xs">
              <thead>
                <tr>
                  <th className="border border-slate-300 bg-slate-50 px-2 py-1">Installment</th>
                  <th className="border border-slate-300 bg-slate-50 px-2 py-1">Due date</th>
                  <th className="border border-slate-300 bg-slate-50 px-2 py-1 text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {b.installments!.map((i) => (
                  <tr key={i.id}>
                    <td className="border border-slate-300 px-2 py-0.5">{i.label}</td>
                    <td className="border border-slate-300 px-2 py-0.5">{formatDate(i.dueDate)}</td>
                    <td className="num border border-slate-300 px-2 py-0.5 text-right">{formatPKR(i.amountDue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
        <ol className="mt-6 list-decimal space-y-1 pl-5 text-xs text-slate-700">
          <li>This allotment is provisional and becomes final on receipt of the full price.</li>
          <li>Installments are payable on or before the due date. Late payments may attract a surcharge as per society policy.</li>
          <li>Persistent default may result in cancellation of the booking as per society rules.</li>
          <li>Development, possession and transfer charges, if any, are payable as notified by the society.</li>
        </ol>
        <div className="mt-16 flex justify-between text-xs">
          <div className="w-48 border-t border-slate-500 pt-1 text-center">Allottee signature</div>
          <div className="w-48 border-t border-slate-500 pt-1 text-center">Authorised signatory</div>
        </div>
      </article>
    </>
  );
}
