'use client';

import Link from 'next/link';
import { useState } from 'react';
import { toast } from 'sonner';
import { Empty, PageHeader, Pagination, Panel, Select, Spinner, StatusBadge, Table, Td, Textarea, Th } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import type { Lead, LeadStatus, Paged } from '@/lib/types';
import { useApi } from '@/lib/use-api';

const STATUSES: LeadStatus[] = ['NEW', 'CONTACTED', 'CONVERTED', 'CLOSED'];

export default function LeadsPage() {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const { data, loading, reload } = useApi<Paged<Lead>>('/leads', { status, page });

  async function update(l: Lead, patch: Partial<Lead>) {
    try {
      await api(`/leads/${l.id}`, { method: 'PATCH', body: patch });
      toast.success('Lead updated');
      reload();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  return (
    <>
      <PageHeader title="Leads" description="Call-back requests from the website. Mark each one as you follow up." />
      <Panel padded={false}>
        <div className="border-b border-slate-200 p-3">
          <Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="max-w-[200px]" aria-label="Status">
            <option value="">All leads</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s.charAt(0) + s.slice(1).toLowerCase()}
              </option>
            ))}
          </Select>
        </div>
        {loading && !data ? (
          <Spinner />
        ) : data?.items.length === 0 ? (
          <Empty title="No leads here">New enquiries from the website contact form appear in this list.</Empty>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Received</Th>
                <Th>Name</Th>
                <Th>Contact</Th>
                <Th>Interested in</Th>
                <Th>Message</Th>
                <Th>Follow-up notes</Th>
                <Th>Status</Th>
              </tr>
            </thead>
            <tbody>
              {data?.items.map((l) => (
                <tr key={l.id} className="align-top">
                  <Td className="whitespace-nowrap text-slate-500">{formatDateTime(l.createdAt)}</Td>
                  <Td className="font-medium">{l.name}</Td>
                  <Td className="whitespace-nowrap">
                    <a href={`tel:${l.phone}`} className="text-pine hover:underline">
                      {l.phone}
                    </a>
                    {l.email && <div className="text-xs text-slate-500">{l.email}</div>}
                  </Td>
                  <Td>
                    {l.plot && (
                      <Link href={`/admin/plots?q=${l.plot.plotNumber}`} className="text-pine hover:underline">
                        {l.plot.plotNumber}
                      </Link>
                    )}
                  </Td>
                  <Td className="max-w-xs text-slate-600">{l.message}</Td>
                  <Td className="min-w-[200px]">
                    <Textarea defaultValue={l.notes ?? ''} className="min-h-[40px] text-xs" onBlur={(e) => e.target.value !== (l.notes ?? '') && update(l, { notes: e.target.value })} aria-label="Notes" />
                  </Td>
                  <Td>
                    <div className="space-y-1">
                      <StatusBadge status={l.status} />
                      <Select value={l.status} onChange={(e) => update(l, { status: e.target.value as LeadStatus })} className="h-8 text-xs" aria-label="Change status">
                        {STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s.charAt(0) + s.slice(1).toLowerCase()}
                          </option>
                        ))}
                      </Select>
                    </div>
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
