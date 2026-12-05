'use client';

import Link from 'next/link';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ErrorNote, PageHeader, Panel, Spinner, Stat, Table, Td, Th } from '@/components/ui';
import { formatDateTime, formatPKR, MODE_LABEL } from '@/lib/format';
import { useApi } from '@/lib/use-api';

interface Dashboard {
  plots: Record<string, number>;
  bookings: number;
  totalSales: number;
  collectedThisMonth: number;
  outstanding: number;
  overdueAmount: number;
  overdueCount: number;
  newLeads: number;
  last12: { month: string; amount: number }[];
  recentPayments: { id: string; receiptNo: string; amount: number; mode: string; paidAt: string; collectedBy: string; bookingNo: string; customer: string }[];
}

const monthLabel = (m: string) => new Date(m + '-01T00:00:00').toLocaleDateString('en-GB', { month: 'short' });

export default function DashboardPage() {
  const { data, error, loading } = useApi<Dashboard>('/reports/dashboard');
  if (loading && !data) return <Spinner />;
  if (error || !data) return <ErrorNote message={error ?? 'Could not load dashboard'} />;
  const p = data.plots;

  return (
    <>
      <PageHeader title="Dashboard" description="Sales and collections at a glance" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Collected this month" value={formatPKR(data.collectedThisMonth, { compact: true })} />
        <Stat label="Outstanding receivables" value={formatPKR(data.outstanding, { compact: true })} sub={`Across ${data.bookings} bookings`} />
        <Stat label="Overdue" value={formatPKR(data.overdueAmount, { compact: true })} sub={<Link href="/admin/reports?tab=defaulters" className="text-red-700 hover:underline">{data.overdueCount} installments late</Link>} tone={data.overdueCount ? 'red' : 'default'} />
        <Stat label="Total sales value" value={formatPKR(data.totalSales, { compact: true })} sub={<Link href="/admin/leads" className="hover:underline">{data.newLeads} new leads waiting</Link>} />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[2fr_1fr]">
        <Panel title="Collections, last 12 months">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.last12} margin={{ left: 8, right: 8 }}>
                <CartesianGrid vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="month" tickFormatter={monthLabel} tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={(v) => (v >= 100000 ? `${v / 100000}L` : String(v))} tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} width={44} />
                <Tooltip formatter={(v: number) => formatPKR(v)} labelFormatter={(m: string) => new Date(m + '-01T00:00:00').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })} />
                <Bar dataKey="amount" name="Collected" fill="#28604F" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="Plot inventory">
          <div className="flex h-3 overflow-hidden rounded-full" aria-hidden>
            {(['AVAILABLE', 'RESERVED', 'BOOKED', 'SOLD'] as const).map((s) => (
              <div key={s} style={{ width: `${(p[s] / Math.max(1, p.total)) * 100}%`, background: { AVAILABLE: '#3E8E5E', RESERVED: '#6B8FB5', BOOKED: '#D4A03A', SOLD: '#93A39C' }[s] }} />
            ))}
          </div>
          <ul className="mt-4 space-y-2 text-sm">
            {(['AVAILABLE', 'RESERVED', 'BOOKED', 'SOLD'] as const).map((s) => (
              <li key={s} className="flex justify-between">
                <Link href={`/admin/plots?status=${s}`} className="text-slate-600 hover:text-pine">
                  {s.charAt(0) + s.slice(1).toLowerCase()}
                </Link>
                <span className="num font-medium">{p[s]}</span>
              </li>
            ))}
            <li className="flex justify-between border-t border-slate-200 pt-2">
              <span className="text-slate-600">Total plots</span>
              <span className="num font-medium">{p.total}</span>
            </li>
          </ul>
        </Panel>
      </div>

      <Panel title="Latest payments" className="mt-4" padded={false} actions={<Link href="/admin/payments" className="text-sm text-pine hover:underline">All payments</Link>}>
        <Table>
          <thead>
            <tr>
              <Th>Receipt</Th>
              <Th>Customer</Th>
              <Th>Booking</Th>
              <Th>Mode</Th>
              <Th>Received by</Th>
              <Th>When</Th>
              <Th className="text-right">Amount</Th>
            </tr>
          </thead>
          <tbody>
            {data.recentPayments.map((r) => (
              <tr key={r.id}>
                <Td>
                  <Link href={`/receipt/${r.id}`} className="text-pine hover:underline">
                    {r.receiptNo}
                  </Link>
                </Td>
                <Td>{r.customer}</Td>
                <Td>{r.bookingNo}</Td>
                <Td>{MODE_LABEL[r.mode]}</Td>
                <Td>{r.collectedBy}</Td>
                <Td className="whitespace-nowrap">{formatDateTime(r.paidAt)}</Td>
                <Td className={`num text-right font-medium ${r.amount < 0 ? 'text-red-700' : ''}`}>{formatPKR(r.amount)}</Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Panel>
    </>
  );
}
