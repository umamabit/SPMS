'use client';

import { Menu, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

const LINKS = [
  { href: '/', label: 'Home' },
  { href: '/plots', label: 'Plots' },
  { href: '/master-plan', label: 'Master plan' },
  { href: '/payment-plans', label: 'Payment plans' },
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Book a site visit' },
];

export function MobileNav({ light = false }: { light?: boolean }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  useEffect(() => setOpen(false), [pathname]);
  return (
    <div className="md:hidden">
      <button onClick={() => setOpen((o) => !o)} className={`rounded-md p-2 ${light ? 'text-white' : 'text-pine'}`} aria-expanded={open} aria-label={open ? 'Close menu' : 'Open menu'}>
        {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>
      {open && (
        <nav className="absolute inset-x-0 top-16 border-b border-line bg-field px-4 pb-4 shadow-lg" aria-label="Mobile">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="block border-b border-line/60 py-3 text-slate-800">
              {l.label}
            </Link>
          ))}
        </nav>
      )}
    </div>
  );
}
