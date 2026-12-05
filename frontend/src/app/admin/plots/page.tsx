'use client';

import { Plus, Upload } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { toast } from 'sonner';
import { Button, Empty, ErrorNote, Field, Input, Modal, PageHeader, Pagination, Panel, Select, Spinner, StatusBadge, Table, Td, Textarea, Th } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { ATTRIBUTE_LABEL, formatPKR, plotSize } from '@/lib/format';
import type { Paged, Phase, Plot } from '@/lib/types';
import { useApi } from '@/lib/use-api';
import { PlotForm } from './plot-form';

function PlotsInner() {
  const router = useRouter();
  const sp = useSearchParams();
  const filters = { phaseId: sp.get('phaseId') ?? '', blockId: sp.get('blockId') ?? '', status: sp.get('status') ?? '', category: sp.get('category') ?? '', q: sp.get('q') ?? '', page: Number(sp.get('page') ?? 1) };
  const setFilter = (k: string, v: string | number) => {
    const next = new URLSearchParams(sp);
    if (v) next.set(k, String(v));
    else next.delete(k);
    if (k !== 'page') next.delete('page');
    router.replace(`/admin/plots?${next}`);
  };
  const phases = useApi<Phase[]>('/phases');
  const plots = useApi<Paged<Plot>>('/plots', { ...filters, pageSize: 25 });
  const [editing, setEditing] = useState<Plot | 'new' | null>(null);
  const [statusFor, setStatusFor] = useState<Plot | null>(null);
  const [importing, setImporting] = useState(false);
  const blocks = (phases.data ?? []).filter((p) => !filters.phaseId || p.id === filters.phaseId).flatMap((p) => p.blocks.map((b) => ({ ...b, label: `${p.name}, Block ${b.name}` })));

  return (
    <>
      <PageHeader
        title="Plots"
        description="Inventory across all phases. Booking a plot changes its status automatically."
        actions={
          <>
            <Button variant="secondary" onClick={() => setImporting(true)}>
              <Upload className="h-4 w-4" /> Import from Excel
            </Button>
            <Button onClick={() => setEditing('new')}>
              <Plus className="h-4 w-4" /> Add plot
            </Button>
          </>
        }
      />
      <Panel padded={false}>
        <div className="grid gap-2 border-b border-slate-200 p-3 sm:grid-cols-2 lg:grid-cols-5">
          <Input placeholder="Search plot number" defaultValue={filters.q} onKeyDown={(e) => e.key === 'Enter' && setFilter('q', (e.target as HTMLInputElement).value)} onBlur={(e) => e.target.value !== filters.q && setFilter('q', e.target.value)} aria-label="Search plot number" />
          <Select value={filters.phaseId} onChange={(e) => setFilter('phaseId', e.target.value)} aria-label="Phase">
            <option value="">All phases</option>
            {phases.data?.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Select>
          <Select value={filters.blockId} onChange={(e) => setFilter('blockId', e.target.value)} aria-label="Block">
            <option value="">All blocks</option>
            {blocks.map((b) => (
              <option key={b.id} value={b.id}>
                {b.label}
              </option>
            ))}
          </Select>
          <Select value={filters.status} onChange={(e) => setFilter('status', e.target.value)} aria-label="Status">
            <option value="">Any status</option>
            {['AVAILABLE', 'RESERVED', 'BOOKED', 'SOLD'].map((s) => (
              <option key={s} value={s}>
                {s.charAt(0) + s.slice(1).toLowerCase()}
              </option>
            ))}
          </Select>
          <Select value={filters.category} onChange={(e) => setFilter('category', e.target.value)} aria-label="Category">
            <option value="">Any category</option>
            <option value="RESIDENTIAL">Residential</option>
            <option value="COMMERCIAL">Commercial</option>
          </Select>
        </div>
        {plots.error && <div className="p-3"><ErrorNote message={plots.error} /></div>}
        {plots.loading && !plots.data ? (
          <Spinner />
        ) : plots.data && plots.data.items.length === 0 ? (
          <Empty title="No plots match these filters">Clear a filter, or add plots one at a time or from an Excel sheet.</Empty>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Plot</Th>
                <Th>Location</Th>
                <Th>Size</Th>
                <Th>Features</Th>
                <Th className="text-right">Price</Th>
                <Th>Status</Th>
                <Th>Booked by</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {plots.data?.items.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50">
                  <Td className="font-medium">{p.plotNumber}</Td>
                  <Td>
                    {p.block.phase.name}, Block {p.block.name}
                  </Td>
                  <Td className="whitespace-nowrap">
                    {plotSize(p.size, p.sizeUnit)} {p.category === 'COMMERCIAL' && <span className="text-xs text-slate-500">commercial</span>}
                  </Td>
                  <Td className="text-slate-600">{p.attributes.map((a) => ATTRIBUTE_LABEL[a]).join(', ')}</Td>
                  <Td className="num text-right">{formatPKR(p.totalPrice)}</Td>
                  <Td>
                    <StatusBadge status={p.status} />
                  </Td>
                  <Td>
                    {p.bookings?.[0] && (
                      <Link href={`/admin/bookings/${p.bookings[0].id}`} className="text-pine hover:underline">
                        {p.bookings[0].customer.fullName}
                      </Link>
                    )}
                  </Td>
                  <Td className="whitespace-nowrap text-right">
                    {p.status === 'AVAILABLE' && (
                      <Link href={`/admin/bookings/new?plotId=${p.id}`} className="mr-3 text-sm font-medium text-pine hover:underline">
                        Book
                      </Link>
                    )}
                    <button onClick={() => setEditing(p)} className="mr-3 text-sm text-pine hover:underline">
                      Edit
                    </button>
                    {!p.bookings?.length && (
                      <button onClick={() => setStatusFor(p)} className="text-sm text-pine hover:underline">
                        Status
                      </button>
                    )}
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
        {plots.data && <Pagination page={plots.data.page} pages={plots.data.pages} total={plots.data.total} onPage={(p) => setFilter('page', p)} />}
      </Panel>

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing === 'new' ? 'Add plot' : `Edit plot ${editing?.plotNumber ?? ''}`} wide>
        {editing && phases.data && (
          <PlotForm
            plot={editing === 'new' ? undefined : editing}
            phases={phases.data}
            onSaved={() => {
              setEditing(null);
              plots.reload();
            }}
          />
        )}
      </Modal>
      <Modal open={!!statusFor} onClose={() => setStatusFor(null)} title={`Change status of plot ${statusFor?.plotNumber ?? ''}`}>
        {statusFor && (
          <StatusForm
            plot={statusFor}
            onDone={() => {
              setStatusFor(null);
              plots.reload();
            }}
          />
        )}
      </Modal>
      <Modal open={importing} onClose={() => setImporting(false)} title="Import plots from Excel">
        {importing && <ImportForm onDone={() => plots.reload()} />}
      </Modal>
    </>
  );
}

function StatusForm({ plot, onDone }: { plot: Plot; onDone: () => void }) {
  const [status, setStatus] = useState(plot.status === 'AVAILABLE' ? 'RESERVED' : 'AVAILABLE');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api(`/plots/${plot.id}/status`, { method: 'PATCH', body: { status, reason } });
      toast.success(`Plot ${plot.plotNumber} is now ${status.toLowerCase()}`);
      onDone();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }
  return (
    <form onSubmit={save} className="space-y-4">
      <p className="text-sm text-slate-600">Use this to hold a plot off the market. Booked and sold statuses are set by creating a booking.</p>
      <Field label="New status">
        <Select value={status} onChange={(e) => setStatus(e.target.value as Plot['status'])}>
          <option value="AVAILABLE">Available</option>
          <option value="RESERVED">Reserved (held, not for sale)</option>
        </Select>
      </Field>
      <Field label="Reason" hint="Recorded in the audit log">
        <Textarea required minLength={3} value={reason} onChange={(e) => setReason(e.target.value)} />
      </Field>
      <div className="flex justify-end">
        <Button type="submit" loading={saving}>
          Change status
        </Button>
      </div>
    </form>
  );
}

function ImportForm({ onDone }: { onDone: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ created: number; skipped: number; errors: { row: number; message: string }[] } | null>(null);
  async function upload(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    setBusy(true);
    const fd = new FormData();
    fd.append('file', file);
    try {
      const r = await api<typeof result>('/plots/import', { body: fd });
      setResult(r);
      onDone();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={upload} className="space-y-4 text-sm">
      <p className="text-slate-600">
        One row per plot with columns Phase, Block, Plot Number, Size, Size Unit, Category, Attributes, Base Price, Extra Charges. Missing phases and blocks are created. Plots that already exist are skipped.
      </p>
      <a href="/api/plots/import/template" className="inline-block font-medium text-pine hover:underline">
        Download the template
      </a>
      <Input type="file" accept=".xlsx" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="py-2" />
      <Button type="submit" disabled={!file} loading={busy}>
        Import plots
      </Button>
      {result && (
        <div className="space-y-2 rounded-md border border-slate-200 p-3">
          <p>
            <strong>{result.created}</strong> plots added, <strong>{result.skipped}</strong> skipped.
          </p>
          {result.errors.length > 0 && (
            <ul className="max-h-48 list-disc space-y-1 overflow-y-auto pl-5 text-red-800">
              {result.errors.map((e, i) => (
                <li key={i}>
                  Row {e.row}: {e.message}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </form>
  );
}

export default function PlotsPage() {
  return (
    <Suspense>
      <PlotsInner />
    </Suspense>
  );
}
