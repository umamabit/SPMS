'use client';

import { MessageCircle, Smartphone } from 'lucide-react';
import { useState } from 'react';
import { ComingSoon, Field, PageHeader, Panel, SoonButton, Textarea } from '@/components/ui';

/**
 * Planned feature (PRD 7.8, Phase 2): automated SMS / WhatsApp reminders.
 * UI only — nothing here is saved or sent; there is no backend for it yet.
 */
const RULES = [
  { key: 'before', label: '3 days before an installment is due', sample: 'Dear {name}, your installment of {amount} for plot {plot} is due on {due_date}. Please pay at the sales office or by bank transfer. Royal Orchard' },
  { key: 'due', label: 'On the due date', sample: 'Dear {name}, your installment of {amount} for plot {plot} is due today. Thank you for paying on time. Royal Orchard' },
  { key: 'overdue', label: '7 days after the due date if still unpaid', sample: 'Dear {name}, your installment of {amount} for plot {plot} was due on {due_date} and is now overdue. Please contact the sales office. Royal Orchard' },
];

const SAMPLE = { name: 'Ayesha Siddiqui', amount: 'Rs 157,500', plot: 'A-102', due_date: '10 Nov 2026' };
const fill = (t: string) => t.replace(/\{(\w+)\}/g, (_, k: keyof typeof SAMPLE) => SAMPLE[k] ?? `{${k}}`);

export default function RemindersPage() {
  const [templates, setTemplates] = useState(Object.fromEntries(RULES.map((r) => [r.key, r.sample])));
  const [preview, setPreview] = useState(RULES[0].key);

  return (
    <>
      <PageHeader title="Reminders" description="Automatic SMS and WhatsApp reminders to customers before and after installments fall due." actions={<ComingSoon />} />
      <p className="mb-4 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
        Reminders are planned for a later release. You can look through the settings below, but nothing is saved and no messages are sent. Until then, call customers from the defaulters report.
      </p>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Panel title="When to send">
          <div className="space-y-5">
            <fieldset className="flex flex-wrap gap-4 text-sm" disabled>
              <legend className="mb-2 text-sm font-medium text-slate-700">Channels</legend>
              <label className="inline-flex items-center gap-2 text-slate-500">
                <input type="checkbox" defaultChecked className="accent-pine" /> <Smartphone className="h-4 w-4" /> SMS
              </label>
              <label className="inline-flex items-center gap-2 text-slate-500">
                <input type="checkbox" defaultChecked className="accent-pine" /> <MessageCircle className="h-4 w-4" /> WhatsApp
              </label>
            </fieldset>
            {RULES.map((r) => (
              <div key={r.key} className="space-y-2 border-t border-slate-100 pt-4">
                <label className="flex items-center gap-2 text-sm text-slate-500">
                  <input type="checkbox" defaultChecked disabled className="accent-pine" />
                  <span className="font-medium text-slate-700">{r.label}</span>
                </label>
                <Field label="Message" hint="Placeholders: {name} {amount} {plot} {due_date}">
                  <Textarea value={templates[r.key]} onChange={(e) => setTemplates({ ...templates, [r.key]: e.target.value })} onFocus={() => setPreview(r.key)} className="min-h-[72px]" />
                </Field>
              </div>
            ))}
            <div className="flex justify-end border-t border-slate-100 pt-4">
              <SoonButton variant="primary" note="Saving reminder settings is not available yet">
                Save reminder settings
              </SoonButton>
            </div>
          </div>
        </Panel>

        <Panel title="What the customer sees" className="self-start">
          <p className="mb-3 text-xs text-slate-500">Preview for {SAMPLE.name}, plot {SAMPLE.plot}. Click a message on the left to preview it.</p>
          <div className="rounded-2xl bg-[#e7f6e7] p-3">
            <div className="ml-auto max-w-[90%] rounded-xl rounded-tr-sm bg-white px-3 py-2 text-sm leading-relaxed text-slate-800 shadow-sm">{fill(templates[preview])}</div>
          </div>
          <p className="mt-3 text-xs text-slate-500">{fill(templates[preview]).length} characters{fill(templates[preview]).length > 160 ? ', sent as 2 SMS' : ''}</p>
          <SoonButton className="mt-4 w-full" note="Test messages are not available yet">
            Send a test message
          </SoonButton>
        </Panel>
      </div>
    </>
  );
}
