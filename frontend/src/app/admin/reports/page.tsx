'use client';

import { Download } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { toast } from 'sonner';
import { Button, cx, Empty, ErrorNote, Input, PageHeader, Panel, Select, SoonButton, Spinner, Table, Td, Th } from '@/components/ui';
import { api, errorMessage, qs } from '@/lib/api';
import { formatDate, formatPKR, isoDay, MODE_LABEL } from '@/lib/format';
import type { Report, ReportColumn, User } from '@/lib/types';
import { useApi } from '@/lib/use-api';

const TABS = [
  { key: 'collections', label: 'Collections' },
  { key: 'dues', label: 'Outstanding dues' },
  { key: 'defaulters', label: 'Defaulters' },
  { key: 'sales', label: 'Sales' },
] as const;
type Tab = (typeof TABS)[number]['key'];

const monthStart = () => {
  const d = new Date();
  return isoDay(new Date(d.getFullYear(), d.getMonth(), 1));
};

function cell(v: unknown, c: ReportColumn) {
  if (v === null || v === undefined || v === '') return '';
  if (c.format === 'money') return formatPKR(v as number);
  if (c.format === 'date') return formatDate(v as string);
  return String(v);
}

function ReportsInner() {
  const sp = useSearchParams();
  const router = useRouter();
  const tab = (sp.get('tab') as Tab) || 'collections';
  const [f, setF] = useState({ from: monthStart(), to: isoDay(), collectedById: '', mode: '' });
  const query = tab === 'collections' ? f : tab === 'sales' ? { from: f.from, to: f.to } : {};
  const { data, error, loading, reload } = useApi<Report>(`/reports/${tab}`, query);
  const users = useApi<User[]>(tab === 'collections' ? '/users' : null);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  const exportHref = (format: 'xlsx' | 'pdf') => `/api/reports/${tab}${qs({ ...query, format })}`;
  const moneyCols = data?.columns.filter((c) => c.format === 'money').map((c) => c.key) ?? [];

  async function lateFee(installmentId: string) {
    try {
      await api(`/installments/${installmentId}/late-fee`, { method: 'POST' });
      toast.success('Late fee added');
      reload();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  return (
    <>
      <PageHeader
        title="Reports"
        actions={
          <>
            <a href={exportHref('xlsx')}>
              <Button variant="secondary">
                <Download className="h-4 w-4" /> Excel
              </Button>
            </a>
            <a href={exportHref('pdf')}>
              <Button variant="secondary">
                <Download className="h-4 w-4" /> PDF
              </Button>
            </a>
          </>
        }
      />
      <div className="mb-4 flex gap-1 overflow-x-auto border-b border-slate-200" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => router.replace(`/admin/reports?tab=${t.key}`)}
            className={cx('-mb-px whitespace-nowrap border-b-2 px-4 py-2 text-sm', tab === t.key ? 'border-pine font-medium text-pine' : 'border-transparent text-slate-600 hover:text-slate-900')}
          >
            {t.label}
          </button>
        ))}
      </div>

      {(tab === 'collections' || tab === 'sales') && (
        <div className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-sm">
            <span className="text-slate-600">From</span>
            <Input type="date" value={f.from} onChange={set('from')} />
          </label>
          <label className="text-sm">
            <span className="text-slate-600">To</span>
            <Input type="date" value={f.to} onChange={set('to')} />
          </label>
          {tab === 'collections' && (
            <>
              <label className="text-sm">
                <span className="text-slate-600">Received by</span>
                <Select value={f.collectedById} onChange={set('collectedById')}>
                  <option value="">All staff</option>
                  {users.data?.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </Select>
              </label>
              <label className="text-sm">
                <span className="text-slate-600">Mode</span>
                <Select value={f.mode} onChange={set('mode')}>
                  <option value="">All modes</option>
                  {Object.entries(MODE_LABEL).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </Select>
              </label>
            </>
          )}
        </div>
      )}

      {error && <ErrorNote message={error} />}
      {loading && !data ? (
        <Spinner />
      ) : data ? (
        <>
          {tab === 'collections' && data.extra && (
            <div className="num mb-4 grid grid-cols-2 gap-3 lg:grid-cols-5">
              <div className="rounded-lg border border-slate-200 bg-white px-4 py-3">
                <p className="text-xs text-slate-500">Total collected</p>
                <p className="text-lg font-semibold">{formatPKR(data.totals?.amount ?? 0)}</p>
              </div>
              {Object.entries(data.extra.byMode).map(([m, v]) => (
                <div key={m} className="rounded-lg border border-slate-200 bg-white px-4 py-3">
                  <p className="text-xs text-slate-500">{MODE_LABEL[m]}</p>
                  <p className="text-lg font-semibold">{formatPKR(v)}</p>
                </div>
              ))}
            </div>
          )}
          <Panel title={data.subtitle ? `${data.title}, ${data.subtitle}` : data.title} padded={false}>
            {data.rows.length === 0 ? (
              <Empty title={tab === 'defaulters' ? 'No overdue installments' : 'Nothing to report for this period'} />
            ) : (
              <Table>
                <thead>
                  <tr>
                    {data.columns.map((c) => (
                      <Th key={c.key} className={c.format === 'money' || c.format === 'number' ? 'text-right' : undefined}>
                        {c.header}
                      </Th>
                    ))}
                    {tab === 'defaulters' && <Th />}
                  </tr>
                </thead>
                <tbody>
                  {data.rows.map((r, i) => (
                    <tr key={i} className="hover:bg-slate-50">
                      {data.columns.map((c) => (
                        <Td key={c.key} className={c.format === 'money' || c.format === 'number' ? 'num whitespace-nowrap text-right' : undefined}>
                          {c.key === 'bookingNo' && r.bookingId ? (
                            <Link href={`/admin/bookings/${r.bookingId}`} className="text-pine hover:underline">
                              {String(r.bookingNo)}
                            </Link>
                          ) : (
                            cell(r[c.key], c)
                          )}
                        </Td>
                      ))}
                      {tab === 'defaulters' && (
                        <Td className="whitespace-nowrap text-right">
                          <span className="inline-flex items-center gap-3">
                            {!r.lateFee && (
                              <button onClick={() => lateFee(String(r.installmentId))} className="text-xs text-pine hover:underline">
                                Add late fee
                              </button>
                            )}
                            <SoonButton size="sm" variant="ghost" note="SMS / WhatsApp reminders are coming soon. Call the customer for now.">
                              Send reminder
                            </SoonButton>
                          </span>
                        </Td>
                      )}
                    </tr>
                  ))}
                </tbody>
                {data.totals && (
                  <tfoot>
                    <tr className="font-semibold">
                      {data.columns.map((c, i) => (
                        <Td key={c.key} className={c.format === 'money' || c.format === 'number' ? 'num text-right' : undefined}>
                          {i === 0 ? 'Total' : moneyCols.includes(c.key) && data.totals![c.key] !== undefined ? formatPKR(data.totals![c.key]) : c.format === 'number' && data.totals![c.key] !== undefined ? data.totals![c.key] : ''}
                        </Td>
                      ))}
                      {tab === 'defaulters' && <Td />}
                    </tr>
                  </tfoot>
                )}
              </Table>
            )}
          </Panel>
        </>
      ) : null}
    </>
  );
}

export default function ReportsPage() {
  return (
    <Suspense>
      <ReportsInner />
    </Suspense>
  );
}
