import { Building2, GraduationCap, Landmark, ShieldCheck, Trees, Zap } from 'lucide-react';
import Link from 'next/link';
import { Hero } from '@/components/public/hero';
import { Reveal } from '@/components/public/motion';
import { MapLegend, PlotMap } from '@/components/public/plot-map';
import { monthlyFrom, PlotRow } from '@/components/public/plot-row';
import { formatPKR } from '@/lib/format';
import { getFeatured, getPhases, getPlots, getSociety, getSocietyMap, mapTotals } from '@/lib/public-data';

const AMENITIES = [
  { icon: Trees, title: 'Parks in every block' },
  { icon: Landmark, title: 'Central mosque' },
  { icon: GraduationCap, title: 'Schools on site' },
  { icon: Building2, title: 'Commercial hub' },
  { icon: ShieldCheck, title: 'Gated and guarded' },
  { icon: Zap, title: 'Underground utilities' },
];

export default async function HomePage() {
  const [society, map, phases, featured, cheapest] = await Promise.all([
    getSociety(),
    getSocietyMap(),
    getPhases(),
    getFeatured(),
    getPlots({ status: 'AVAILABLE', sort: 'price_asc', pageSize: '1' }),
  ]);
  const totals = mapTotals(map);
  const lowest = cheapest.items[0];
  const example = lowest ? monthlyFrom(lowest.totalPrice) : null;

  return (
    <>
      <Hero
        headline={society.tagline ?? society.name}
        intro={`A gated, master-planned community in ${society.city ?? 'the city'} with parks, schools and a commercial hub. Book a plot with 20% down and pay the rest in easy installments.`}
        phases={phases}
        available={totals.available}
        monthlyFrom={example?.monthly ?? null}
      />

      <section id="map" className="scroll-mt-16 bg-field">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-20 lg:grid-cols-[1fr_1.4fr]">
          <Reveal>
            <h2 className="font-display text-4xl text-pine">See every plot, live</h2>
            <p className="mt-4 text-lg leading-relaxed text-slate-700">
              This is the society plan as the sales office sees it. Green plots are open for booking, gold ones are already booked. Select any green square to see its size, price and payment options.
            </p>
            <div className="mt-6">
              <MapLegend {...totals} />
            </div>
            <Link href="/master-plan" className="mt-8 inline-block rounded-md bg-pine px-5 py-3 font-medium text-white transition hover:bg-pine-700">
              Open the full master plan
            </Link>
          </Reveal>
          <Reveal delay={150} as="figure">
            <PlotMap phases={map} animate className="h-auto w-full drop-shadow-xl" />
          </Reveal>
        </div>
      </section>

      <section className="border-y border-line bg-white">
        <div className="mx-auto max-w-6xl px-4 py-20">
          <Reveal>
            <h2 className="font-display text-4xl text-pine">Where you can buy</h2>
          </Reveal>
          <ul className="mt-10 divide-y divide-line">
            {phases.map((p, i) => {
              const total = p.blocks.reduce((s, b) => s + (b.counts.total ?? 0), 0);
              const available = p.blocks.reduce((s, b) => s + (b.counts.available ?? 0), 0);
              return (
                <Reveal as="li" key={p.id} delay={i * 120} className="grid gap-3 py-7 md:grid-cols-[200px_1fr_240px] md:items-center">
                  <p className="font-display text-2xl text-pine">{p.name}</p>
                  <p className="text-slate-600">{p.description}</p>
                  <div>
                    <div className="h-2 overflow-hidden rounded-full bg-field" aria-hidden>
                      <div className="grow-bar h-full rounded-full bg-gradient-to-r from-plot-available to-[#5BB07E]" style={{ width: `${total ? (available / total) * 100 : 0}%` }} />
                    </div>
                    <Link href={`/plots?phaseId=${p.id}`} className="mt-2 inline-block text-sm font-medium text-pine hover:underline">
                      {available} of {total} plots available
                    </Link>
                  </div>
                </Reveal>
              );
            })}
          </ul>
        </div>
      </section>

      {featured.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-20">
          <Reveal className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="font-display text-4xl text-pine">Plots worth a look</h2>
            <Link href="/plots" className="text-sm font-medium text-pine hover:underline">
              See all {totals.available} available plots
            </Link>
          </Reveal>
          <Reveal delay={120}>
            <ul className="mt-8 divide-y divide-line border-y border-line">
              {featured.map((p) => (
                <PlotRow key={p.id} plot={p} />
              ))}
            </ul>
          </Reveal>
        </section>
      )}

      {example && lowest && (
        <section className="relative overflow-hidden bg-pine text-white">
          <div className="absolute inset-0 bg-[radial-gradient(60%_80%_at_100%_0%,#D4A03A30,transparent_60%)]" aria-hidden />
          <div className="relative mx-auto grid max-w-6xl gap-10 px-4 py-20 md:grid-cols-2 md:items-center">
            <Reveal>
              <h2 className="font-display text-4xl">Book with 20% now, pay the rest over three years</h2>
              <p className="mt-4 text-lg text-pine-100">
                Take plot {lowest.plotNumber} at {formatPKR(lowest.totalPrice)}: you pay {formatPKR(example.down)} at booking, then {formatPKR(example.monthly)} a month for 36 months. Every installment is recorded against your file and you get a printed receipt each time.
              </p>
              <Link href="/payment-plans" className="mt-8 inline-block rounded-md bg-gold px-6 py-3 font-medium text-pine-900 transition hover:bg-[#e0b04e]">
                Work out your own plan
              </Link>
            </Reveal>
            <Reveal delay={150}>
              <ol className="num space-y-3 rounded-xl border border-white/10 bg-white/5 p-6 text-sm backdrop-blur">
                {[
                  ['At booking', example.down],
                  ['Month 1', example.monthly],
                  ['Month 2', example.monthly],
                  ['…', null],
                  ['Month 36', Number(lowest.totalPrice) - example.down - example.monthly * 35],
                ].map(([k, v]) => (
                  <li key={String(k)} className="flex justify-between border-b border-white/10 pb-2 last:border-0 last:pb-0">
                    <span className="text-pine-100">{k}</span>
                    <span className="font-semibold">{v === null ? '' : formatPKR(v as number)}</span>
                  </li>
                ))}
              </ol>
            </Reveal>
          </div>
        </section>
      )}

      <section className="mx-auto max-w-6xl px-4 py-20">
        <Reveal>
          <h2 className="font-display text-4xl text-pine">Built for family life</h2>
          <p className="mt-3 max-w-2xl text-lg text-slate-600">{society.description}</p>
        </Reveal>
        <ul className="mt-10 grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3">
          {AMENITIES.map(({ icon: Icon, title }, i) => (
            <Reveal as="li" key={title} delay={i * 80} className="flex items-center gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-pine-50 text-plot-available">
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              <span className="font-medium text-slate-800">{title}</span>
            </Reveal>
          ))}
        </ul>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-20">
        <Reveal className="flex flex-col items-start justify-between gap-6 rounded-2xl bg-gradient-to-br from-pine to-pine-700 p-10 text-white md:flex-row md:items-center">
          <div>
            <h2 className="font-display text-3xl">See the plots in person</h2>
            <p className="mt-2 text-pine-100">Our team will show you around the site and answer questions about prices and possession.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/contact" className="rounded-md bg-gold px-6 py-3 font-medium text-pine-900 transition hover:bg-[#e0b04e]">
              Book a site visit
            </Link>
            {society.phone && (
              <a href={`tel:${society.phone.replace(/\s/g, '')}`} className="rounded-md border border-white/30 px-6 py-3 font-medium text-white transition hover:bg-white/10">
                Call {society.phone}
              </a>
            )}
          </div>
        </Reveal>
      </section>
    </>
  );
}
