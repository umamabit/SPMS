'use client';

import { Plus } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Button, Empty, ErrorNote, Input, PageHeader, Pagination, Panel, Select, Spinner, StatusBadge, Table, Td, Th } from '@/components/ui';
import { formatDate, formatPKR } from '@/lib/format';
import type { Booking, Paged } from '@/lib/types';
import { useApi } from '@/lib/use-api';

export default function BookingsPage() {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const { data, error, loading } = useApi<Paged<Booking>>('/bookings', { q, status, page, pageSize: 25 });

  return (
    <>
      <PageHeader
        title="Bookings"
        actions={
          <Link href="/admin/bookings/new">
            <Button>
              <Plus className="h-4 w-4" /> New booking
            </Button>
          </Link>
        }
      />
      <Panel padded={false}>
        <div className="grid gap-2 border-b border-slate-200 p-3 sm:grid-cols-[1fr_200px]">
          <Input placeholder="Search booking no., customer, CNIC or plot" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} aria-label="Search bookings" />
          <Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Status">
            <option value="">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="PAID">Paid in full</option>
            <option value="CANCELLED">Cancelled</option>
          </Select>
        </div>
        {error && <div className="p-3"><ErrorNote message={error} /></div>}
        {loading && !data ? (
          <Spinner />
        ) : data?.items.length === 0 ? (
          <Empty title={q || status ? 'No bookings match' : 'No bookings yet'}>Create a booking from an available plot.</Empty>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Booking</Th>
                <Th>Customer</Th>
                <Th>Plot</Th>
                <Th>Plan</Th>
                <Th className="text-right">Net price</Th>
                <Th className="text-right">Remaining</Th>
                <Th>Next due</Th>
                <Th>Status</Th>
              </tr>
            </thead>
            <tbody>
              {data?.items.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50">
                  <Td>
                    <Link href={`/admin/bookings/${b.id}`} className="font-medium text-pine hover:underline">
                      {b.bookingNo}
                    </Link>
                  </Td>
                  <Td>{b.customer.fullName}</Td>
                  <Td>
                    {b.plot.plotNumber} <span className="text-xs text-slate-500">{b.plot.block.phase.name}</span>
                  </Td>
                  <Td>{b.paymentType === 'FULL' ? 'Full payment' : `${b.installmentCount} × ${b.frequency === 'QUARTERLY' ? 'quarterly' : 'monthly'}`}</Td>
                  <Td className="num text-right">{formatPKR(b.netAmount)}</Td>
                  <Td className="num text-right">{b.summary && formatPKR(b.summary.remaining)}</Td>
                  <Td className="whitespace-nowrap">
                    {b.status === 'ACTIVE' && b.summary?.nextDue && (
                      <span className={b.summary.overdueCount ? 'text-red-700' : ''}>{formatDate(b.summary.nextDue.dueDate)}</span>
                    )}
                  </Td>
                  <Td>
                    <StatusBadge status={b.status} />
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
        {data && <Pagination page={data.page} pages={data.pages} total={data.total} onPage={setPage} />}
      </Panel>
    </>
  );
}
