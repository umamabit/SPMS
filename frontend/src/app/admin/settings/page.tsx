'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button, ComingSoon, Field, Input, PageHeader, Panel, Select, SoonButton, Spinner, Textarea } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { num } from '@/lib/format';
import type { Society } from '@/lib/types';
import { useApi } from '@/lib/use-api';

export default function SettingsPage() {
  const { data } = useApi<Society>('/settings');
  const [f, setF] = useState<Record<string, string | boolean>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (data)
      setF({
        name: data.name, tagline: data.tagline ?? '', description: data.description ?? '', address: data.address ?? '', city: data.city ?? '', phone: data.phone ?? '', email: data.email ?? '',
        masterPlanUrl: data.masterPlanUrl ?? '', lateFeeEnabled: data.lateFeeEnabled, lateFeeType: data.lateFeeType, lateFeeValue: String(num(data.lateFeeValue)), graceDays: String(data.graceDays),
      });
  }, [data]);

  if (!data || !('name' in f)) return <Spinner />;
  const text = (k: string) => ({ value: String(f[k] ?? ''), onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value }) });

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const body = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, typeof v === 'string' && v === '' && k !== 'name' ? undefined : v]));
      await api('/settings', { method: 'PATCH', body: { ...body, lateFeeValue: +f.lateFeeValue, graceDays: +f.graceDays } });
      toast.success('Settings saved');
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save}>
      <PageHeader title="Settings" actions={<Button type="submit" loading={saving}>Save settings</Button>} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Society profile (shown on the website and receipts)">
          <div className="space-y-4">
            <Field label="Society name">
              <Input required {...text('name')} />
            </Field>
            <Field label="Tagline (home page headline)">
              <Input {...text('tagline')} />
            </Field>
            <Field label="About text">
              <Textarea {...text('description')} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Address">
                <Input {...text('address')} />
              </Field>
              <Field label="City">
                <Input {...text('city')} />
              </Field>
              <Field label="Phone">
                <Input {...text('phone')} />
              </Field>
              <Field label="Email">
                <Input type="email" {...text('email')} />
              </Field>
            </div>
            <Field label="Master plan image URL" hint="Optional. Shown on the Master plan page.">
              <Input type="url" {...text('masterPlanUrl')} />
            </Field>
          </div>
        </Panel>
        <Panel title="Late payment policy">
          <div className="space-y-4">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={!!f.lateFeeEnabled} onChange={(e) => setF({ ...f, lateFeeEnabled: e.target.checked })} className="accent-pine" />
              Allow admins to add a late fee to overdue installments
            </label>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Fee type">
                <Select {...text('lateFeeType')} disabled={!f.lateFeeEnabled}>
                  <option value="FLAT">Fixed amount</option>
                  <option value="PERCENT">Percent of installment</option>
                </Select>
              </Field>
              <Field label={f.lateFeeType === 'PERCENT' ? 'Percent' : 'Amount (Rs)'}>
                <Input type="number" min="0" step="0.01" {...text('lateFeeValue')} disabled={!f.lateFeeEnabled} />
              </Field>
              <Field label="Grace period (days)">
                <Input type="number" min="0" {...text('graceDays')} disabled={!f.lateFeeEnabled} />
              </Field>
            </div>
            <p className="text-sm text-slate-500">Fees are never added automatically. An admin applies them from the defaulters report or the booking page, and each one is recorded in the audit log.</p>
          </div>
        </Panel>
        <Panel title="Online payments" actions={<ComingSoon />} className="lg:col-start-2">
          <fieldset disabled className="space-y-4">
            <p className="text-sm text-slate-500">Let buyers pay tokens and installments by card or online banking, with receipts issued automatically. Planned for a later release; nothing on this panel is saved.</p>
            <Field label="Payment provider">
              <Select defaultValue="">
                <option value="">Choose a provider</option>
                <option>JazzCash</option>
                <option>Easypaisa</option>
                <option>Bank card gateway</option>
              </Select>
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Merchant ID">
                <Input placeholder="Provided by your bank" />
              </Field>
              <Field label="Account for settlements">
                <Input placeholder="IBAN" />
              </Field>
            </div>
            <SoonButton note="Connecting a payment provider is coming soon">Connect provider</SoonButton>
          </fieldset>
        </Panel>
      </div>
    </form>
  );
}
