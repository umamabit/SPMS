import { SiteFooter, SiteHeader } from '@/components/public/site-chrome';
import { getSociety } from '@/lib/public-data';

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const society = await getSociety();
  return (
    <div className="flex min-h-screen flex-col bg-field">
      <SiteHeader society={society} />
      <main className="flex-1">{children}</main>
      <SiteFooter society={society} />
    </div>
  );
}
