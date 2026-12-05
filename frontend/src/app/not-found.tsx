import Link from 'next/link';

export default function NotFoundPage() {
  return (
    <main className="grid min-h-[60vh] place-items-center bg-field px-4 text-center">
      <div>
        <h1 className="font-display text-3xl text-pine">This page isn't here</h1>
        <p className="mt-2 text-slate-600">The plot may have been sold, or the link is out of date.</p>
        <Link href="/plots" className="mt-6 inline-block rounded-md bg-pine px-5 py-2.5 font-medium text-white">
          Browse available plots
        </Link>
      </div>
    </main>
  );
}
