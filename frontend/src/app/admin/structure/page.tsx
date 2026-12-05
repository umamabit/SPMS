'use client';

import { Plus } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button, Field, Input, Modal, PageHeader, Panel, Spinner, Textarea } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import type { Phase } from '@/lib/types';
import { useApi } from '@/lib/use-api';

type Editing = { kind: 'phase'; phase?: Phase } | { kind: 'block'; phaseId: string; block?: { id: string; name: string } } | null;

export default function StructurePage() {
  const { data, loading, reload } = useApi<Phase[]>('/phases');
  const [editing, setEditing] = useState<Editing>(null);

  async function remove(kind: 'phases' | 'blocks', id: string, label: string) {
    if (!confirm(`Delete ${label}? This cannot be undone.`)) return;
    try {
      await api(`/${kind}/${id}`, { method: 'DELETE' });
      toast.success(`${label} deleted`);
      reload();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  return (
    <>
      <PageHeader
        title="Phases & blocks"
        description="How the society is divided. Plots belong to a block."
        actions={
          <Button onClick={() => setEditing({ kind: 'phase' })}>
            <Plus className="h-4 w-4" /> Add phase
          </Button>
        }
      />
      {loading && !data ? (
        <Spinner />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {data?.map((p) => (
            <Panel
              key={p.id}
              title={p.name}
              actions={
                <>
                  <Button size="sm" variant="ghost" onClick={() => setEditing({ kind: 'phase', phase: p })}>
                    Edit
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => setEditing({ kind: 'block', phaseId: p.id })}>
                    Add block
                  </Button>
                </>
              }
            >
              {p.description && <p className="mb-3 text-sm text-slate-600">{p.description}</p>}
              <ul className="divide-y divide-slate-100 text-sm">
                {p.blocks.map((b) => (
                  <li key={b.id} className="flex items-center justify-between py-2">
                    <span className="font-medium">Block {b.name}</span>
                    <span className="num flex items-center gap-4 text-slate-500">
                      {b.counts.total} plots, {b.counts.AVAILABLE} available
                      <button onClick={() => setEditing({ kind: 'block', phaseId: p.id, block: b })} className="text-pine hover:underline">
                        Rename
                      </button>
                      {b.counts.total === 0 && (
                        <button onClick={() => remove('blocks', b.id, `Block ${b.name}`)} className="text-red-700 hover:underline">
                          Delete
                        </button>
                      )}
                    </span>
                  </li>
                ))}
                {p.blocks.length === 0 && (
                  <li className="flex justify-between py-2 text-slate-500">
                    No blocks yet.
                    <button onClick={() => remove('phases', p.id, p.name)} className="text-red-700 hover:underline">
                      Delete phase
                    </button>
                  </li>
                )}
              </ul>
            </Panel>
          ))}
        </div>
      )}
      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing?.kind === 'phase' ? (editing.phase ? 'Edit phase' : 'Add phase') : editing?.block ? 'Rename block' : 'Add block'}>
        {editing && (
          <StructureForm
            editing={editing}
            onDone={() => {
              setEditing(null);
              reload();
            }}
          />
        )}
      </Modal>
    </>
  );
}

function StructureForm({ editing, onDone }: { editing: NonNullable<Editing>; onDone: () => void }) {
  const isPhase = editing.kind === 'phase';
  const [name, setName] = useState(isPhase ? editing.phase?.name ?? '' : editing.block?.name ?? '');
  const [description, setDescription] = useState(isPhase ? editing.phase?.description ?? '' : '');
  const [sortOrder, setSortOrder] = useState(isPhase ? String(editing.phase?.sortOrder ?? 0) : '0');
  const [saving, setSaving] = useState(false);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing.kind === 'phase') {
        const body = { name, description, sortOrder: +sortOrder };
        if (editing.phase) await api(`/phases/${editing.phase.id}`, { method: 'PATCH', body });
        else await api('/phases', { body });
      } else if (editing.block) await api(`/blocks/${editing.block.id}`, { method: 'PATCH', body: { name } });
      else await api('/blocks', { body: { phaseId: editing.phaseId, name } });
      toast.success('Saved');
      onDone();
    } catch (err) {
      toast.error(errorMessage(err));
      setSaving(false);
    }
  }
  return (
    <form onSubmit={save} className="space-y-4">
      <Field label={isPhase ? 'Phase name' : 'Block name'}>
        <Input required value={name} onChange={(e) => setName(e.target.value)} autoFocus />
      </Field>
      {isPhase && (
        <>
          <Field label="Description shown on the website">
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} />
          </Field>
          <Field label="Display order">
            <Input type="number" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} />
          </Field>
        </>
      )}
      <div className="flex justify-end">
        <Button type="submit" loading={saving}>
          Save
        </Button>
      </div>
    </form>
  );
}
