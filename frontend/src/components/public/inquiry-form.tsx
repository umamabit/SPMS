'use client';

import { CheckCircle2 } from 'lucide-react';
import { useState } from 'react';
import { Button, ErrorNote, Field, Input, Textarea } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';

export function InquiryForm({ plotId, plotLabel, compact }: { plotId?: string; plotLabel?: string; compact?: boolean }) {
  const [form, setForm] = useState({ name: '', phone: '', email: '', message: plotLabel ? `I'm interested in ${plotLabel}. Please call me with details.` : '' });
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm({ ...form, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState('sending');
    setError(null);
    try {
      await api('/public/inquiries', { body: { ...form, email: form.email || undefined, plotId } });
      setState('sent');
    } catch (err) {
      setError(errorMessage(err));
      setState('idle');
    }
  }

  if (state === 'sent')
    return (
      <div className="flex gap-3 rounded-lg border border-plot-available/30 bg-white p-5">
        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-plot-available" aria-hidden />
        <div>
          <p className="font-medium text-pine">Request received</p>
          <p className="mt-1 text-sm text-slate-600">Our sales team will call you on {form.phone}, usually within one working day.</p>
        </div>
      </div>
    );

  return (
    <form onSubmit={submit} className="space-y-4">
      {error && <ErrorNote message={error} />}
      <div className={compact ? 'space-y-4' : 'grid gap-4 sm:grid-cols-2'}>
        <Field label="Your name">
          <Input required minLength={2} value={form.name} onChange={set('name')} autoComplete="name" />
        </Field>
        <Field label="Phone number" hint="We'll call you on this number">
          <Input required type="tel" value={form.phone} onChange={set('phone')} autoComplete="tel" placeholder="0300 1234567" />
        </Field>
      </div>
      <Field label="Email (optional)">
        <Input type="email" value={form.email} onChange={set('email')} autoComplete="email" />
      </Field>
      <Field label="What are you looking for?">
        <Textarea value={form.message} onChange={set('message')} placeholder="Plot size, budget, preferred phase…" />
      </Field>
      <Button type="submit" size="lg" loading={state === 'sending'} className="w-full sm:w-auto">
        Request a call back
      </Button>
    </form>
  );
}
