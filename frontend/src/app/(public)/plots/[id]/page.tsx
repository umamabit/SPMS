import Link from 'next/link';
import { notFound } from 'next/navigation';
import { InquiryForm } from '@/components/public/inquiry-form';
import { monthlyFrom } from '@/components/public/plot-row';
import { ATTRIBUTE_LABEL, formatPKR, plotSize } from '@/lib/format';
import { getPlot } from '@/lib/public-data';
import { NotFound } from '@/lib/server';
import type { Plot } from '@/lib/types';

async function load(id: string): Promise<Plot> {
  try {
    return await getPlot(id);
  } catch (e) {
    if (e instanceof NotFound) notFound();
    throw e;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const p = await load((await params).id);
  return { title: `Plot ${p.plotNumber}, ${plotSize(p.size, p.sizeUnit)}` };
}

export default async function PlotPage({ params }: { params: Promise<{ id: string }> }) {
  const plot = await load((await params).id);
  const booked = plot.status === 'BOOKED';
  const plans = [
    { label: '1 year', ...monthlyFrom(plot.totalPrice, 0.3, 12), months: 12, downPct: 30 },
    { label: '3 years', ...monthlyFrom(plot.totalPrice, 0.2, 36), months: 36, downPct: 20 },
  ];
  const kind = plot.category === 'COMMERCIAL' ? 'commercial' : 'residential';

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <nav className="text-sm text-slate-500" aria-label="Breadcrumb">
        <Link href="/plots" className="hover:text-pine">
          Plots
        </Link>{' '}
        /{' '}
        <Link href={`/plots?phaseId=${plot.block.phase.id}`} className="hover:text-pine">
          {plot.block.phase.name}
        </Link>{' '}
        / Block {plot.block.name}
      </nav>
      <div className="mt-4 grid gap-10 lg:grid-cols-[1fr_380px]">
        <div>
          <h1 className="font-display text-4xl text-pine">
            Plot {plot.plotNumber}
          </h1>
          <p className="mt-2 text-lg text-slate-700">
            {plotSize(plot.size, plot.sizeUnit)} {kind} plot in {plot.block.phase.name}, Block {plot.block.name}
          </p>
          {booked && <p className="mt-4 rounded-md bg-gold-100 px-4 py-3 text-sm text-amber-900">This plot has been booked. Ask us about similar plots in the same block.</p>}

          <dl className="num mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-4">
            {[
              ['Price', formatPKR(plot.totalPrice)],
              ['Size', plotSize(plot.size, plot.sizeUnit)],
              ['Type', kind.charAt(0).toUpperCase() + kind.slice(1)],
              ['Features', plot.attributes.length ? plot.attributes.map((a) => ATTRIBUTE_LABEL[a]).join(', ') : 'Standard'],
            ].map(([k, v]) => (
              <div key={k} className="bg-white p-4">
                <dt className="text-sm text-slate-500">{k}</dt>
                <dd className="mt-1 font-semibold text-slate-900">{v}</dd>
              </div>
            ))}
          </dl>
          {plot.description && <p className="mt-6 max-w-prose leading-relaxed text-slate-700">{plot.description}</p>}

          {!booked && (
            <section className="mt-10">
              <h2 className="font-display text-2xl text-pine">Ways to pay for this plot</h2>
              <div className="num mt-4 overflow-hidden rounded-xl border border-line bg-white">
                <div className="grid grid-cols-3 border-b border-line bg-field px-4 py-2 text-sm text-slate-600">
                  <span>Plan</span>
                  <span>At booking</span>
                  <span>Then</span>
                </div>
                <div className="grid grid-cols-3 border-b border-line px-4 py-3 text-sm">
                  <span className="font-medium text-slate-900">Full payment</span>
                  <span>{formatPKR(plot.totalPrice)}</span>
                  <span className="text-slate-500">Nothing more</span>
                </div>
                {plans.map((p) => (
                  <div key={p.label} className="grid grid-cols-3 border-b border-line px-4 py-3 text-sm last:border-0">
                    <span className="font-medium text-slate-900">
                      {p.label} installments
                    </span>
                    <span>
                      {formatPKR(p.down)} <span className="text-slate-500">({p.downPct}%)</span>
                    </span>
                    <span>
                      {formatPKR(p.monthly)} a month × {p.months}
                    </span>
                  </div>
                ))}
              </div>
              <p className="mt-2 text-sm text-slate-500">
                Figures are a guide. Your exact schedule is printed when you book. <Link href="/payment-plans" className="text-pine underline">How installments work</Link>
              </p>
            </section>
          )}
        </div>

        <aside className="self-start rounded-xl border border-line bg-white p-6 lg:sticky lg:top-24">
          <h2 className="font-display text-xl text-pine">{booked ? 'Find a similar plot' : 'Reserve this plot'}</h2>
          <p className="mb-5 mt-1 text-sm text-slate-600">Leave your number and the sales office will call you back.</p>
          <InquiryForm plotId={plot.id} plotLabel={`plot ${plot.plotNumber} (${plot.block.phase.name}, Block ${plot.block.name})`} compact />
          {!booked && (
            <div className="mt-6 border-t border-line pt-5">
              <div className="flex items-center justify-between gap-2">
                <p className="font-medium text-slate-900">Pay your token online</p>
                <span className="rounded bg-gold-100 px-2 py-0.5 text-xs font-medium text-amber-900">Coming soon</span>
              </div>
              <p className="mt-1 text-sm text-slate-600">Card and online bank payments are on the way. For now, pay at the sales office by cash, cheque or bank transfer.</p>
              <button type="button" disabled className="mt-3 h-11 w-full cursor-not-allowed rounded-md border border-line bg-field text-sm font-medium text-slate-400">
                Pay online
              </button>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
