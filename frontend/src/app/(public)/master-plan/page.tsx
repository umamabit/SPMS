import { PageBanner } from '@/components/public/site-chrome';
import Link from 'next/link';
import { MapLegend, PlotMap } from '@/components/public/plot-map';
import { getSociety, getSocietyMap, mapTotals } from '@/lib/public-data';

export const metadata = { title: 'Master plan' };

export default async function MasterPlanPage() {
  const [society, map] = await Promise.all([getSociety(), getSocietyMap()]);
  const totals = mapTotals(map);
  return (
    <>
    <PageBanner title="Master plan" intro={`Every plot in ${society.name}, block by block. Select a green or gold square to see that plot's size, price and payment options.`} />
    <div className="mx-auto max-w-6xl px-4 pb-16">
      <div className="mt-6">
        <MapLegend {...totals} />
      </div>
      <div className="mt-4 overflow-x-auto rounded-xl border border-line bg-white p-3">
        <PlotMap phases={map} tile={30} className="h-auto w-full min-w-[640px]" />
      </div>

      {society.masterPlanUrl && (
        <figure className="mt-10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={society.masterPlanUrl} alt={`${society.name} approved master plan`} className="w-full rounded-xl border border-line" />
          <figcaption className="mt-2 text-sm text-slate-500">Approved layout plan</figcaption>
        </figure>
      )}

      <div className="mt-12 grid gap-8 md:grid-cols-3">
        {map.map((p) => (
          <section key={p.id}>
            <h2 className="font-display text-2xl text-pine">{p.name}</h2>
            {p.description && <p className="mt-1 text-sm text-slate-600">{p.description}</p>}
            <ul className="mt-4 divide-y divide-line border-y border-line text-sm">
              {p.blocks.map((b) => {
                const available = b.plots.filter((x) => x.status === 'AVAILABLE').length;
                return (
                  <li key={b.id} className="flex items-center justify-between py-2.5">
                    <span>Block {b.name}</span>
                    <Link href={`/plots?blockId=${b.id}`} className="font-medium text-pine hover:underline">
                      {available} of {b.plots.length} available
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
    </>
  );
}
