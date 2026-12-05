import { PageBanner } from '@/components/public/site-chrome';
import Link from 'next/link';
import { PlotRow } from '@/components/public/plot-row';
import { getPhases, getPlots } from '@/lib/public-data';

export const metadata = { title: 'Plots for sale' };

type SP = Record<string, string | undefined>;

export default async function PlotsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page ?? 1));
  const [phases, result] = await Promise.all([
    getPhases(),
    getPlots({ ...sp, status: sp.status || 'AVAILABLE', page: String(page), pageSize: '20' }),
  ]);
  const blocks = phases.find((p) => p.id === sp.phaseId)?.blocks ?? phases.flatMap((p) => p.blocks.map((b) => ({ ...b, name: `${p.name}, Block ${b.name}` })));
  const pageHref = (p: number) => `/plots?${new URLSearchParams({ ...Object.fromEntries(Object.entries(sp).filter(([, v]) => v) as [string, string][]), page: String(p) })}`;
  const sel = 'h-10 w-full rounded-md border border-line bg-white px-3 text-sm';

  return (
    <>
    <PageBanner title="Plots for sale" intro="Prices include development charges. Availability updates as soon as the sales office books a plot." />
    <div className="mx-auto max-w-6xl px-4 pb-16">
      <div className="mt-2 grid gap-8 lg:grid-cols-[260px_1fr]">
        <form className="space-y-4 self-start rounded-xl border border-line bg-white p-5" aria-label="Filter plots">
          <label className="block text-sm">
            <span className="font-medium text-slate-700">Phase</span>
            <select name="phaseId" defaultValue={sp.phaseId ?? ''} className={`${sel} mt-1.5`}>
              <option value="">All phases</option>
              {phases.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            <span className="font-medium text-slate-700">Block</span>
            <select name="blockId" defaultValue={sp.blockId ?? ''} className={`${sel} mt-1.5`}>
              <option value="">All blocks</option>
              {blocks.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name.startsWith('Phase') ? b.name : `Block ${b.name}`}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            <span className="font-medium text-slate-700">Type</span>
            <select name="category" defaultValue={sp.category ?? ''} className={`${sel} mt-1.5`}>
              <option value="">Any type</option>
              <option value="RESIDENTIAL">Residential</option>
              <option value="COMMERCIAL">Commercial</option>
            </select>
          </label>
          <label className="block text-sm">
            <span className="font-medium text-slate-700">Size</span>
            <select name="sizeUnit" defaultValue={sp.sizeUnit ?? ''} className={`${sel} mt-1.5`}>
              <option value="">Any size</option>
              <option value="MARLA">Marla</option>
              <option value="KANAL">Kanal</option>
            </select>
          </label>
          <fieldset className="text-sm">
            <legend className="font-medium text-slate-700">Budget (Rs)</legend>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              <input name="priceMin" type="number" min={0} step={100000} placeholder="Min" defaultValue={sp.priceMin} className={sel} aria-label="Minimum price" />
              <input name="priceMax" type="number" min={0} step={100000} placeholder="Max" defaultValue={sp.priceMax} className={sel} aria-label="Maximum price" />
            </div>
          </fieldset>
          <label className="block text-sm">
            <span className="font-medium text-slate-700">Show</span>
            <select name="status" defaultValue={sp.status ?? 'AVAILABLE'} className={`${sel} mt-1.5`}>
              <option value="AVAILABLE">Available only</option>
              <option value="AVAILABLE,BOOKED">Available and booked</option>
            </select>
          </label>
          <label className="block text-sm">
            <span className="font-medium text-slate-700">Sort</span>
            <select name="sort" defaultValue={sp.sort ?? ''} className={`${sel} mt-1.5`}>
              <option value="">By location</option>
              <option value="price_asc">Lowest price first</option>
              <option value="price_desc">Highest price first</option>
            </select>
          </label>
          <div className="flex gap-2">
            <button className="h-10 flex-1 rounded-md bg-pine text-sm font-medium text-white hover:bg-pine-700">Apply filters</button>
            <Link href="/plots" className="grid h-10 place-items-center rounded-md px-3 text-sm text-pine hover:bg-pine-50">
              Clear
            </Link>
          </div>
        </form>

        <section aria-live="polite">
          <p className="text-sm text-slate-600">
            {result.total === 0 ? 'No plots match these filters.' : `${result.total} ${result.total === 1 ? 'plot' : 'plots'} found`}
          </p>
          {result.total === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-line p-8 text-center">
              <p className="text-slate-700">Try a wider budget or another phase, or tell us what you need and we will call you when a match opens up.</p>
              <Link href="/contact" className="mt-4 inline-block rounded-md bg-pine px-4 py-2 text-sm font-medium text-white">
                Tell us what you need
              </Link>
            </div>
          ) : (
            <ul className="mt-3 divide-y divide-line border-y border-line">
              {result.items.map((p) => (
                <PlotRow key={p.id} plot={p} />
              ))}
            </ul>
          )}
          {result.pages > 1 && (
            <nav className="mt-6 flex items-center justify-between text-sm" aria-label="Pagination">
              {page > 1 ? <Link href={pageHref(page - 1)} className="font-medium text-pine hover:underline">Previous page</Link> : <span />}
              <span className="text-slate-500">
                Page {page} of {result.pages}
              </span>
              {page < result.pages ? <Link href={pageHref(page + 1)} className="font-medium text-pine hover:underline">Next page</Link> : <span />}
            </nav>
          )}
        </section>
      </div>
    </div>
    </>
  );
}
