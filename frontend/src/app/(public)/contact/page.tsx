import { PageBanner } from '@/components/public/site-chrome';
import { InquiryForm } from '@/components/public/inquiry-form';
import { getSociety } from '@/lib/public-data';

export const metadata = { title: 'Contact and site visits' };

export default async function ContactPage() {
  const s = await getSociety();
  return (
    <>
    <PageBanner title="Book a site visit" intro="Tell us when suits you and what you are looking for. We will call to confirm a time and have suitable plots ready to show you." />
    <div className="mx-auto grid max-w-6xl gap-10 px-4 pb-16 lg:grid-cols-[1.3fr_1fr]">
      <div>
        <div className="mt-2 rounded-xl border border-line bg-white p-6 shadow-sm">
          <InquiryForm />
        </div>
      </div>
      <aside className="mt-2 space-y-6 self-start">
        <div>
          <h2 className="font-semibold text-slate-900">Visit the sales office</h2>
          <p className="mt-1 text-slate-700">{[s.address, s.city].filter(Boolean).join(', ')}</p>
          <p className="mt-1 text-sm text-slate-500">Monday to Saturday, 10am to 6pm</p>
        </div>
        {s.phone && (
          <div>
            <h2 className="font-semibold text-slate-900">Call us</h2>
            <a href={`tel:${s.phone.replace(/\s/g, '')}`} className="mt-1 block text-lg text-pine hover:underline">
              {s.phone}
            </a>
          </div>
        )}
        {s.email && (
          <div>
            <h2 className="font-semibold text-slate-900">Email</h2>
            <a href={`mailto:${s.email}`} className="mt-1 block text-pine hover:underline">
              {s.email}
            </a>
          </div>
        )}
      </aside>
    </div>
    </>
  );
}
