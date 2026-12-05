'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Empty, Input, Panel, Spinner, Table, Td, Th } from '@/components/ui';
import { formatPKR, isoDay, MODE_LABEL, num } from '@/lib/format';
import type { Payment } from '@/lib/types';
import { useApi } from '@/lib/use-api';

interface Mine { date: string; items: Payment[]; total: number; byMode: Record<string, number> }

/** Cashier's own collection log for a day — the only financial summary a cashier can see. */
export default function TodayPage() {
  const [date, setDate] = useState(isoDay());
  const { data, loading } = useApi<Mine>('/payments/mine', { date });
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">My collections</h1>
          <p className="text-sm text-slate-500">Use this to reconcile your cash drawer at the end of the day.</p>
        </div>
        <label className="text-sm">
          <span className="sr-only">Date</span>
          <Input type="date" max={isoDay()} value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
      </div>
      {loading && !data ? (
        <Spinner />
      ) : data ? (
        <>
          <div className="num mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
            <div className="rounded-lg border border-pine bg-pine px-4 py-3 text-white">
              <p className="text-xs text-pine-100">Total</p>
              <p className="text-lg font-semibold">{formatPKR(data.total)}</p>
            </div>
            {Object.entries(MODE_LABEL).map(([k, v]) => (
              <div key={k} className="rounded-lg border border-slate-200 bg-white px-4 py-3">
                <p className="text-xs text-slate-500">{v}</p>
                <p className="text-lg font-semibold">{formatPKR(data.byMode[k] ?? 0)}</p>
              </div>
            ))}
          </div>
          <Panel className="mt-4" padded={false}>
            {data.items.length === 0 ? (
              <Empty title="No payments recorded on this day" />
            ) : (
              <Table>
                <thead>
                  <tr>
                    <Th>Time</Th>
                    <Th>Receipt</Th>
                    <Th>Customer</Th>
                    <Th>Plot</Th>
                    <Th>Mode</Th>
                    <Th className="text-right">Amount</Th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((p) => (
                    <tr key={p.id}>
                      <Td className="whitespace-nowrap">{new Date(p.createdAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</Td>
                      <Td>
                        <Link href={`/receipt/${p.id}`} className="text-pine hover:underline">
                          {p.receiptNo}
                        </Link>
                      </Td>
                      <Td>{p.booking?.customer.fullName}</Td>
                      <Td>{p.booking?.plot.plotNumber}</Td>
                      <Td>{MODE_LABEL[p.mode]}</Td>
                      <Td className={`num text-right font-medium ${num(p.amount) < 0 ? 'text-red-700' : ''}`}>{formatPKR(p.amount)}</Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </Panel>
        </>
      ) : null}
    </>
  );
}
