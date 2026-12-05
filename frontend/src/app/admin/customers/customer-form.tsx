'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Button, ErrorNote, Field, Input, Textarea } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import type { Customer } from '@/lib/types';

/** Formats digits as 12345-1234567-1 while typing. */
export function formatCnic(v: string) {
  const d = v.replace(/\D/g, '').slice(0, 13);
  return [d.slice(0, 5), d.slice(5, 12), d.slice(12)].filter(Boolean).join('-');
}

export function CustomerForm({ customer, onSaved }: { customer?: Customer; onSaved: (c: Customer) => void }) {
  const [f, setF] = useState({
    fullName: customer?.fullName ?? '',
    cnic: customer?.cnic ?? '',
    phone: customer?.phone ?? '',
    email: customer?.email ?? '',
    address: customer?.address ?? '',
    nomineeName: customer?.nomineeName ?? '',
    nomineeCnic: customer?.nomineeCnic ?? '',
    nomineeRelation: customer?.nomineeRelation ?? '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof f, fmt?: (v: string) => string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: fmt ? fmt(e.target.value) : e.target.value });

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const body = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.trim() || undefined]));
    try {
      const c = customer ? await api<Customer>(`/customers/${customer.id}`, { method: 'PATCH', body }) : await api<Customer>('/customers', { body });
      toast.success(customer ? 'Customer updated' : `${c.fullName} added`);
      onSaved(c);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-4">
      {error && <ErrorNote message={error} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name (as on CNIC)">
          <Input required minLength={2} value={f.fullName} onChange={set('fullName')} />
        </Field>
        <Field label="CNIC">
          <Input required pattern="\d{5}-\d{7}-\d" placeholder="12345-1234567-1" value={f.cnic} onChange={set('cnic', formatCnic)} inputMode="numeric" />
        </Field>
        <Field label="Phone">
          <Input required minLength={7} value={f.phone} onChange={set('phone')} type="tel" />
        </Field>
        <Field label="Email (optional)">
          <Input type="email" value={f.email} onChange={set('email')} />
        </Field>
      </div>
      <Field label="Address">
        <Textarea value={f.address} onChange={set('address')} className="min-h-[60px]" />
      </Field>
      <fieldset className="grid gap-4 rounded-md border border-slate-200 p-3 sm:grid-cols-3">
        <legend className="px-1 text-sm font-medium text-slate-700">Nominee / next of kin</legend>
        <Field label="Name">
          <Input value={f.nomineeName} onChange={set('nomineeName')} />
        </Field>
        <Field label="CNIC">
          <Input pattern="\d{5}-\d{7}-\d" placeholder="12345-1234567-1" value={f.nomineeCnic} onChange={set('nomineeCnic', formatCnic)} inputMode="numeric" />
        </Field>
        <Field label="Relation">
          <Input value={f.nomineeRelation} onChange={set('nomineeRelation')} />
        </Field>
      </fieldset>
      <div className="flex justify-end">
        <Button type="submit" loading={saving}>
          {customer ? 'Save changes' : 'Add customer'}
        </Button>
      </div>
    </form>
  );
}
