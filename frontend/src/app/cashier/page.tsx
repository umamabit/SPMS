'use client';

import { Search } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Badge, Empty, ErrorNote, Spinner, StatusBadge } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { formatDate, formatPKR } from '@/lib/format';
import type { Booking } from '@/lib/types';

/** Search, select, collect, print — the counter workflow starts here. */
export default function CashierSearchPage() {
  const [q, setQ] = useState('');
  const [results, setResults] = useState<Booking[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const term = q.trim();
    if (!term) {
      setResults(null);
      return;
    }
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        setResults(await api<Booking[]>('/payments/lookup', { query: { q: term } }));
        setError(null);
      } catch (e) {
        setError(errorMessage(e));
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  return (
    <>
      <h1 className="text-xl font-semibold text-slate-900">Collect a payment</h1>
      <p className="mt-1 text-sm text-slate-500">Search by plot number, customer name, CNIC, phone or booking number.</p>
      <div className="relative mt-5">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" aria-hidden />
        <input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="e.g. A-102, Ayesha, 35201-2345678-2"
          className="h-14 w-full rounded-lg border border-slate-300 bg-white pl-12 pr-4 text-lg shadow-sm focus:border-pine-600 focus:outline-none focus:ring-2 focus:ring-pine-100"
          aria-label="Search bookings"
        />
      </div>
      <div className="mt-4" aria-live="polite">
        {error && <ErrorNote message={error} />}
        {loading && !results && <Spinner label="Searching" />}
        {results && results.length === 0 && (
          <div className="rounded-lg border border-dashed border-slate-300 bg-white">
            <Empty title={`No active booking matches "${q}"`}>Check the spelling, or try the plot number exactly as printed (e.g. A-102).</Empty>
          </div>
        )}
        <ul className="space-y-2">
          {results?.map((b) => {
            const s = b.summary!;
            return (
              <li key={b.id}>
                <Link href={`/cashier/booking/${b.id}`} className="block rounded-lg border border-slate-200 bg-white p-4 hover:border-pine-600 hover:shadow-sm">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-slate-900">{b.customer.fullName}</p>
                      <p className="text-sm text-slate-500">
                        Plot {b.plot.plotNumber}, {b.plot.block.phase.name} Block {b.plot.block.name}. Booking {b.bookingNo}. CNIC {b.customer.cnic}
                      </p>
                    </div>
                    <div className="num text-right">
                      {b.status === 'PAID' ? (
                        <StatusBadge status="PAID" />
                      ) : (
                        <>
                          <p className="text-xs text-slate-500">Next due</p>
                          <p className="text-lg font-semibold">{s.nextDue ? formatPKR(s.nextDue.amount) : ''}</p>
                          {s.nextDue && <p className="text-xs text-slate-500">{formatDate(s.nextDue.dueDate)}</p>}
                        </>
                      )}
                    </div>
                  </div>
                  {s.overdueCount > 0 && (
                    <Badge tone="red" className="mt-2">
                      {s.overdueCount} overdue, {formatPKR(s.overdueAmount)}
                    </Badge>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}
