'use client';

import { useState } from 'react';
import { Empty, Input, PageHeader, Pagination, Panel, Select, Spinner, Table, Td, Th } from '@/components/ui';
import { formatDateTime, humanize } from '@/lib/format';
import type { Paged } from '@/lib/types';
import { useApi } from '@/lib/use-api';

interface AuditRow { id: string; action: string; entity: string; entityId: string; details: Record<string, unknown> | null; createdAt: string; user: { name: string; role: string } | null }

const ENTITIES = ['Payment', 'Booking', 'Plot', 'Customer', 'Installment', 'User', 'Society', 'Lead', 'Phase', 'Block'];

export default function AuditPage() {
  const [f, setF] = useState({ entity: '', from: '', to: '' });
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<string | null>(null);
  const { data, loading } = useApi<Paged<AuditRow>>('/audit', { ...f, page, pageSize: 50 });
  return (
    <>
      <PageHeader title="Audit log" description="Who changed what, and when. Entries cannot be edited or removed." />
      <Panel padded={false}>
        <div className="grid gap-2 border-b border-slate-200 p-3 sm:grid-cols-3">
          <Select value={f.entity} onChange={(e) => { setF({ ...f, entity: e.target.value }); setPage(1); }} aria-label="Record type">
            <option value="">All record types</option>
            {ENTITIES.map((e) => (
              <option key={e} value={e}>
                {e}
              </option>
            ))}
          </Select>
          <Input type="date" value={f.from} onChange={(e) => { setF({ ...f, from: e.target.value }); setPage(1); }} aria-label="From" />
          <Input type="date" value={f.to} onChange={(e) => { setF({ ...f, to: e.target.value }); setPage(1); }} aria-label="To" />
        </div>
        {loading && !data ? (
          <Spinner />
        ) : data?.items.length === 0 ? (
          <Empty title="No entries for these filters" />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>When</Th>
                <Th>Who</Th>
                <Th>Action</Th>
                <Th>Record</Th>
                <Th>Details</Th>
              </tr>
            </thead>
            <tbody>
              {data?.items.map((r) => (
                <tr key={r.id} className="align-top">
                  <Td className="whitespace-nowrap text-slate-500">{formatDateTime(r.createdAt)}</Td>
                  <Td>{r.user?.name ?? 'System'}</Td>
                  <Td className="whitespace-nowrap">{humanize(r.action)}</Td>
                  <Td className="whitespace-nowrap">{r.entity}</Td>
                  <Td>
                    {r.details && (
                      <button onClick={() => setOpen(open === r.id ? null : r.id)} className="text-sm text-pine hover:underline" aria-expanded={open === r.id}>
                        {open === r.id ? 'Hide' : 'Show'}
                      </button>
                    )}
                    {open === r.id && <pre className="mt-2 max-w-xl overflow-x-auto whitespace-pre-wrap rounded bg-slate-50 p-2 text-xs text-slate-700">{JSON.stringify(r.details, null, 2)}</pre>}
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
