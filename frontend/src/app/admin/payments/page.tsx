'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ReverseForm } from '@/components/portal/ledger';
import { Empty, Input, Modal, PageHeader, Pagination, Panel, Select, Spinner, Table, Td, Th } from '@/components/ui';
import { formatDateTime, formatPKR, MODE_LABEL, num } from '@/lib/format';
import type { Paged, Payment, User } from '@/lib/types';
import { useApi } from '@/lib/use-api';

export default function PaymentsPage() {
  const [f, setF] = useState({ q: '', from: '', to: '', mode: '', collectedById: '' });
  const [page, setPage] = useState(1);
  const [reversing, setReversing] = useState<Payment | null>(null);
  const { data, loading, reload } = useApi<Paged<Payment> & { totalAmount: number }>('/payments', { ...f, page, pageSize: 25 });
  const users = useApi<User[]>('/users');
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setF({ ...f, [k]: e.target.value });
    setPage(1);
  };

  return (
    <>
      <PageHeader title="Payments" description="Every receipt issued, including reversals. Payments are never deleted." />
      <Panel padded={false}>
        <div className="grid gap-2 border-b border-slate-200 p-3 sm:grid-cols-2 lg:grid-cols-5">
          <Input placeholder="Receipt, booking or customer" value={f.q} onChange={set('q')} aria-label="Search" />
          <Input type="date" value={f.from} onChange={set('from')} aria-label="From date" />
          <Input type="date" value={f.to} onChange={set('to')} aria-label="To date" />
          <Select value={f.mode} onChange={set('mode')} aria-label="Mode">
            <option value="">All modes</option>
            {Object.entries(MODE_LABEL).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
          <Select value={f.collectedById} onChange={set('collectedById')} aria-label="Received by">
            <option value="">All staff</option>
            {users.data?.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </Select>
        </div>
        {loading && !data ? (
          <Spinner />
        ) : data?.items.length === 0 ? (
          <Empty title="No payments match these filters" />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Receipt</Th>
                <Th>Date</Th>
                <Th>Customer</Th>
                <Th>Booking / plot</Th>
                <Th>Mode</Th>
                <Th>Received by</Th>
                <Th className="text-right">Amount</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {data?.items.map((p) => (
                <tr key={p.id} className={p.isReversed ? 'text-slate-400' : undefined}>
                  <Td>
                    <Link href={`/receipt/${p.id}`} className="text-pine hover:underline">
                      {p.receiptNo}
                    </Link>
                    {p.isReversed && <span className="ml-1 text-xs">(reversed)</span>}
                  </Td>
                  <Td className="whitespace-nowrap">{formatDateTime(p.paidAt)}</Td>
                  <Td>{p.booking?.customer.fullName}</Td>
                  <Td>
                    {p.booking?.bookingNo}, {p.booking?.plot.plotNumber}
                  </Td>
                  <Td>
                    {MODE_LABEL[p.mode]}
                    {p.reference && <span className="block text-xs text-slate-500">{p.reference}</span>}
                  </Td>
                  <Td>{p.collectedBy?.name}</Td>
                  <Td className={`num text-right font-medium ${num(p.amount) < 0 ? 'text-red-700' : ''}`}>{formatPKR(p.amount)}</Td>
                  <Td className="text-right">
                    {!p.isReversed && !p.reversalOfId && num(p.amount) > 0 && (
                      <button onClick={() => setReversing(p)} className="text-sm text-red-700 hover:underline">
                        Reverse
                      </button>
                    )}
                  </Td>
                </tr>
              ))}
            </tbody>
            {data && (
              <tfoot>
                <tr>
                  <Td colSpan={6} className="text-right font-medium">
                    Net total for these filters
                  </Td>
                  <Td className="num text-right font-semibold">{formatPKR(data.totalAmount)}</Td>
                  <Td />
                </tr>
              </tfoot>
            )}
          </Table>
        )}
        {data && <Pagination page={data.page} pages={data.pages} total={data.total} onPage={setPage} />}
      </Panel>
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
    </>
  );
}
