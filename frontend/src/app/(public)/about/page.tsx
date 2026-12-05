import { PageBanner } from '@/components/public/site-chrome';
import { Building2, GraduationCap, Landmark, ShieldCheck, Trees, Zap } from 'lucide-react';
import Link from 'next/link';
import { getSociety } from '@/lib/public-data';

export const metadata = { title: 'About the society' };

const AMENITIES = [
  { icon: Trees, title: 'Parks in every block', body: 'Landscaped green spaces within walking distance of every home.' },
  { icon: Landmark, title: 'Central mosque', body: 'A grand mosque at the heart of Phase 1, with smaller mosques in each phase.' },
  { icon: GraduationCap, title: 'Schools', body: 'Primary and secondary schools planned on site, the first already operating.' },
  { icon: Building2, title: 'Commercial hub', body: 'Shops and offices along the main road for daily needs.' },
  { icon: ShieldCheck, title: 'Gated and guarded', body: 'Controlled entry, boundary wall and round-the-clock security.' },
  { icon: Zap, title: 'Underground utilities', body: 'Electricity, gas and water laid underground in developed phases.' },
];

export default async function AboutPage() {
  const s = await getSociety();
  return (
    <>
    <PageBanner title={`About ${s.name}`} intro={s.tagline} />
    <div className="mx-auto max-w-6xl px-4 pb-16">
      <div className="mt-2 grid gap-10 lg:grid-cols-[1.2fr_1fr]">
        <div>
          <p className="text-lg leading-relaxed text-slate-700">{s.description}</p>
        </div>
        <div className="self-start rounded-xl border border-line bg-white p-6">
          <h2 className="font-semibold text-slate-900">Location</h2>
          <p className="mt-2 text-slate-700">{[s.address, s.city].filter(Boolean).join(', ')}</p>
          <h2 className="mt-5 font-semibold text-slate-900">Sales office</h2>
          <p className="mt-2 text-slate-700">Open Monday to Saturday, 10am to 6pm</p>
          {s.phone && <p className="mt-1 text-slate-700">{s.phone}</p>}
          <Link href="/contact" className="mt-5 inline-block rounded-md bg-pine px-4 py-2 text-sm font-medium text-white hover:bg-pine-700">
            Book a site visit
          </Link>
        </div>
      </div>
      <section className="mt-14">
        <h2 className="font-display text-3xl text-pine">Living here</h2>
        <ul className="mt-6 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
          {AMENITIES.map(({ icon: Icon, title, body }) => (
            <li key={title} className="flex gap-4">
              <Icon className="mt-1 h-6 w-6 shrink-0 text-plot-available" aria-hidden />
              <div>
                <p className="font-medium text-slate-900">{title}</p>
                <p className="mt-1 text-sm text-slate-600">{body}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
    </>
  );
}
