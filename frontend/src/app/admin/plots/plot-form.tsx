'use client';

import Link from 'next/link';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button, ErrorNote, Field, Input, Select, Textarea } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { ATTRIBUTE_LABEL, formatPKR, num } from '@/lib/format';
import type { Phase, Plot, PlotAttribute } from '@/lib/types';

export function PlotForm({ plot, phases, onSaved }: { plot?: Plot; phases: Phase[]; onSaved: () => void }) {
  const [f, setF] = useState({
    blockId: plot?.block.id ?? '',
    plotNumber: plot?.plotNumber ?? '',
    size: plot ? String(num(plot.size)) : '',
    sizeUnit: plot?.sizeUnit ?? 'MARLA',
    category: plot?.category ?? 'RESIDENTIAL',
    attributes: plot?.attributes ?? ([] as PlotAttribute[]),
    basePrice: plot ? String(num(plot.basePrice)) : '',
    extraCharges: plot ? String(num(plot.extraCharges)) : '0',
    description: plot?.description ?? '',
    isFeatured: plot?.isFeatured ?? false,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  const toggle = (a: PlotAttribute) => setF({ ...f, attributes: f.attributes.includes(a) ? f.attributes.filter((x) => x !== a) : [...f.attributes, a] });

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const body = { ...f, size: +f.size, basePrice: +f.basePrice, extraCharges: +f.extraCharges || 0 };
    try {
      if (plot) await api(`/plots/${plot.id}`, { method: 'PATCH', body });
      else await api('/plots', { body });
      toast.success(plot ? `Plot ${f.plotNumber} updated` : `Plot ${f.plotNumber} added`);
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  // Plots belong to blocks; a phase with no blocks has nothing selectable.
  const blockCount = phases.reduce((n, p) => n + p.blocks.length, 0);

  return (
    <form onSubmit={save} className="space-y-4">
      {error && <ErrorNote message={error} />}
      {blockCount === 0 && (
        <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Plots are added to a <strong>block</strong>, and there are no blocks yet.{' '}
          <Link href="/admin/structure" className="font-medium underline">
            Open Phases &amp; blocks
          </Link>{' '}
          and use <strong>Add block</strong> on a phase first.
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Block" hint="Grouped by phase. A phase needs at least one block before plots can be added to it.">
          <Select required value={f.blockId} onChange={set('blockId')}>
            <option value="">{blockCount ? 'Choose a block' : 'No blocks yet'}</option>
            {phases.map((p) => (
              <optgroup key={p.id} label={p.name}>
                {p.blocks.length === 0 ? (
                  <option disabled>No blocks in {p.name} yet</option>
                ) : (
                  p.blocks.map((b) => (
                    <option key={b.id} value={b.id}>
                      {p.name}, Block {b.name}
                    </option>
                  ))
                )}
              </optgroup>
            ))}
          </Select>
        </Field>
        <Field label="Plot number">
          <Input required value={f.plotNumber} onChange={set('plotNumber')} placeholder="A-101" />
        </Field>
        <div className="grid grid-cols-[1fr_120px] gap-2">
          <Field label="Size">
            <Input required type="number" min="0.01" step="0.01" value={f.size} onChange={set('size')} />
          </Field>
          <Field label="Unit">
            <Select value={f.sizeUnit} onChange={set('sizeUnit')}>
              <option value="MARLA">Marla</option>
              <option value="KANAL">Kanal</option>
              <option value="SQFT">Sq ft</option>
            </Select>
          </Field>
        </div>
        <Field label="Category">
          <Select value={f.category} onChange={set('category')}>
            <option value="RESIDENTIAL">Residential</option>
            <option value="COMMERCIAL">Commercial</option>
          </Select>
        </Field>
        <Field label="Base price (Rs)">
          <Input required type="number" min="0" value={f.basePrice} onChange={set('basePrice')} />
        </Field>
        <Field label="Development / feature charges (Rs)">
          <Input type="number" min="0" value={f.extraCharges} onChange={set('extraCharges')} />
        </Field>
      </div>
      <p className="num text-sm text-slate-600">
        Total price: <strong className="text-slate-900">{formatPKR(+f.basePrice + (+f.extraCharges || 0))}</strong>
      </p>
      <fieldset>
        <legend className="text-sm font-medium text-slate-700">Features</legend>
        <div className="mt-2 flex flex-wrap gap-3">
          {(Object.keys(ATTRIBUTE_LABEL) as PlotAttribute[]).map((a) => (
            <label key={a} className="inline-flex items-center gap-2 text-sm">
              <input type="checkbox" checked={f.attributes.includes(a)} onChange={() => toggle(a)} className="accent-pine" />
              {ATTRIBUTE_LABEL[a]}
            </label>
          ))}
        </div>
      </fieldset>
      <Field label="Description shown on the website">
        <Textarea value={f.description} onChange={set('description')} />
      </Field>
      <label className="inline-flex items-center gap-2 text-sm">
        <input type="checkbox" checked={f.isFeatured} onChange={(e) => setF({ ...f, isFeatured: e.target.checked })} className="accent-pine" />
        Feature this plot on the home page
      </label>
      <div className="flex justify-end">
        <Button type="submit" loading={saving}>
          {plot ? 'Save changes' : 'Add plot'}
        </Button>
      </div>
    </form>
  );
}
