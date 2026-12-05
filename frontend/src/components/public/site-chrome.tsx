'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Logo } from '@/components/brand/logo';
import { cx } from '@/components/ui';
import type { PublicSociety } from '@/lib/public-data';
import { MobileNav } from './mobile-nav';

export const NAV = [
  { href: '/', label: 'Home' },
  { href: '/plots', label: 'Plots' },
  { href: '/master-plan', label: 'Master plan' },
  { href: '/payment-plans', label: 'Payment plans' },
  { href: '/about', label: 'About' },
];

/** Transparent over the home hero, solid once the page scrolls (and always on other pages). */
export function SiteHeader({ society }: { society: PublicSociety }) {
  const pathname = usePathname();
  const overHero = pathname === '/';
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 40);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  const clear = overHero && !scrolled;

  return (
    <header className={cx('sticky top-0 z-30 transition-colors duration-300', clear ? 'bg-transparent' : 'border-b border-line/70 bg-field/95 shadow-sm backdrop-blur')}>
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <Link href="/" aria-label={`${society.name} home`}>
          <Logo name={society.name} tone={clear ? 'light' : 'dark'} compact />
        </Link>
        <nav className="hidden items-center gap-7 text-sm md:flex" aria-label="Main">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={(n.href === '/' ? pathname === '/' : pathname.startsWith(n.href)) ? 'page' : undefined}
              className={cx(
                'relative py-1 after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:origin-left after:scale-x-0 after:rounded after:transition-transform hover:after:scale-x-100 aria-[current=page]:after:scale-x-100',
                clear ? 'text-white/85 after:bg-gold hover:text-white' : 'text-slate-700 after:bg-pine hover:text-pine',
              )}
            >
              {n.label}
            </Link>
          ))}
          <Link href="/contact" className={cx('rounded-md px-4 py-2 font-medium transition', clear ? 'bg-gold text-pine-900 hover:bg-[#e0b04e]' : 'bg-pine text-white hover:bg-pine-700')}>
            Book a site visit
          </Link>
        </nav>
        <MobileNav light={clear} />
      </div>
    </header>
  );
}

export function SiteFooter({ society }: { society: PublicSociety }) {
  return (
    <footer className="bg-pine-900 text-pine-100">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Logo name={society.name} tone="light" />
          {society.tagline && <p className="mt-4 max-w-xs text-sm">{society.tagline}</p>}
        </div>
        <div className="text-sm">
          <p className="font-semibold text-white">Sales office</p>
          <p className="mt-2">{[society.address, society.city].filter(Boolean).join(', ')}</p>
          <p className="mt-1">Monday to Saturday, 10am to 6pm</p>
          {society.phone && (
            <p className="mt-1">
              <a href={`tel:${society.phone.replace(/\s/g, '')}`} className="hover:text-white">
                {society.phone}
              </a>
            </p>
          )}
          {society.email && (
            <p className="mt-1">
              <a href={`mailto:${society.email}`} className="hover:text-white">
                {society.email}
              </a>
            </p>
          )}
        </div>
        <nav className="flex flex-col gap-1.5 text-sm" aria-label="Footer">
          {[...NAV, { href: '/contact', label: 'Contact' }].map((n) => (
            <Link key={n.href} href={n.href} className="hover:text-white">
              {n.label}
            </Link>
          ))}
          <Link href="/login" className="mt-3 text-pine-100/60 hover:text-white">
            Staff sign in
          </Link>
        </nav>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-pine-100/60">
        © {new Date().getFullYear()} {society.name}
      </div>
    </footer>
  );
}

/** Banner for inner pages: same dawn palette as the home hero, at a quieter scale. */
export function PageBanner({ title, intro, children }: { title: string; intro?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <section className="relative -mt-16 overflow-hidden bg-field pb-20 pt-28 text-white">
      {/* dark backdrop stops short of the edge so a fractional bottom pixel blends light-on-light, not into a hairline */}
      <div className="absolute inset-x-0 bottom-2 top-0 bg-[radial-gradient(80%_120%_at_85%_100%,#D4A03A40_0%,transparent_60%),linear-gradient(180deg,#0C2621,#1C4A40)]" aria-hidden />
      <svg className="absolute inset-x-0 -bottom-px h-16 w-full" viewBox="0 0 1440 80" preserveAspectRatio="none" aria-hidden>
        <path d="M0 40 C 240 10 480 30 720 25 S 1200 0 1440 30 V80 H0Z" fill="#28604F" opacity="0.6" />
        <path d="M0 60 C 360 40 1080 40 1440 60 V80 H0Z" fill="#F2F5F1" />
      </svg>
      <div className="relative mx-auto max-w-6xl px-4">
        <h1 className="hero-line font-display text-4xl sm:text-5xl">{title}</h1>
        {intro && (
          <p className="hero-line mt-3 max-w-2xl text-lg text-pine-100" style={{ animationDelay: '150ms' }}>
            {intro}
          </p>
        )}
        {children}
      </div>
    </section>
  );
}
