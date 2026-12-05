'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import type { Phase } from '@/lib/types';
import { CountUp } from './motion';

interface HeroProps {
  headline: string;
  intro: string;
  phases: Phase[];
  available: number;
  monthlyFrom: number | null;
}

/** Splits a headline into two balanced lines for the staggered entrance. */
function twoLines(s: string): [string, string] {
  const w = s.split(' ');
  let best = 1, diff = Infinity;
  for (let i = 1; i < w.length; i++) {
    const d = Math.abs(w.slice(0, i).join(' ').length - w.slice(i).join(' ').length);
    if (d < diff) [best, diff] = [i, d];
  }
  return [w.slice(0, best).join(' '), w.slice(best).join(' ')];
}

export function Hero({ headline, intro, phases, available, monthlyFrom }: HeroProps) {
  const root = useRef<HTMLElement>(null);

  // Gentle parallax: each landscape layer reads --scroll and moves at its own rate (see .layer-* in globals.css).
  useEffect(() => {
    const el = root.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => el.style.setProperty('--scroll', String(Math.min(window.scrollY, 900))));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  const [l1, l2] = twoLines(headline);
  const field = 'h-11 w-full rounded-md border border-white/20 bg-white/10 px-3 text-sm text-white [&>option]:text-slate-900 focus:border-white/50 focus:outline-none';

  return (
    <section ref={root} className="hero relative isolate -mt-16 flex min-h-[100svh] items-center overflow-hidden bg-pine-900 pt-16 text-white">
      <Landscape />
      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-48 pt-16 sm:pb-56">
        <h1 className="font-display text-[2.6rem] leading-[1.05] sm:text-6xl lg:text-7xl">
          <span className="hero-line block" style={{ animationDelay: '100ms' }}>
            {l1}
          </span>
          <span className="hero-line block text-gold" style={{ animationDelay: '260ms' }}>
            {l2}
          </span>
        </h1>
        <p className="hero-line mt-6 max-w-xl text-lg leading-relaxed text-pine-100" style={{ animationDelay: '420ms' }}>
          {intro}
        </p>

        <div className="hero-line mt-8 flex flex-wrap gap-3" style={{ animationDelay: '540ms' }}>
          <Link href="/plots" className="rounded-md bg-gold px-6 py-3 font-medium text-pine-900 transition hover:bg-[#e0b04e]">
            View available plots
          </Link>
          <Link href="/contact" className="rounded-md border border-white/30 px-6 py-3 font-medium text-white transition hover:bg-white/10">
            Book a site visit
          </Link>
        </div>

        <form action="/plots" className="hero-line mt-10 grid max-w-3xl gap-3 rounded-xl border border-white/15 bg-white/10 p-4 backdrop-blur-md sm:grid-cols-[1fr_1fr_1fr_auto]" style={{ animationDelay: '660ms' }} aria-label="Find a plot">
          <label>
            <span className="mb-1 block text-xs text-pine-100">Phase</span>
            <select name="phaseId" className={field}>
              <option value="">Any phase</option>
              {phases.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="mb-1 block text-xs text-pine-100">Type</span>
            <select name="category" className={field}>
              <option value="">Any type</option>
              <option value="RESIDENTIAL">Residential</option>
              <option value="COMMERCIAL">Commercial</option>
            </select>
          </label>
          <label>
            <span className="mb-1 block text-xs text-pine-100">Budget up to</span>
            <select name="priceMax" className={field}>
              <option value="">Any budget</option>
              <option value="2500000">Rs 25 lakh</option>
              <option value="5000000">Rs 50 lakh</option>
              <option value="10000000">Rs 1 crore</option>
              <option value="20000000">Rs 2 crore</option>
            </select>
          </label>
          <button className="h-11 self-end rounded-md bg-white px-6 font-medium text-pine transition hover:bg-pine-50">Search</button>
        </form>

        <dl className="hero-line mt-10 grid max-w-2xl grid-cols-3 gap-6" style={{ animationDelay: '800ms' }}>
          <div>
            <dt className="text-sm text-pine-100">Plots open for booking</dt>
            <dd className="mt-1 font-display text-3xl sm:text-4xl">
              <CountUp value={available} />
            </dd>
          </div>
          <div>
            <dt className="text-sm text-pine-100">Phases</dt>
            <dd className="mt-1 font-display text-3xl sm:text-4xl">
              <CountUp value={phases.length} />
            </dd>
          </div>
          {monthlyFrom !== null && (
            <div>
              <dt className="text-sm text-pine-100">Installments from</dt>
              <dd className="mt-1 font-display text-3xl sm:text-4xl">
                <CountUp value={Math.round(monthlyFrom / 1000)} format={(n) => `Rs ${n}k`} />
                <span className="ml-1 font-sans text-sm text-pine-100">/month</span>
              </dd>
            </div>
          )}
        </dl>
      </div>
      <a href="#map" className="scroll-cue absolute bottom-8 left-1/2 z-10 -translate-x-1/2 text-sm text-pine-100 hover:text-white">
        See the master plan
      </a>
    </section>
  );
}

/**
 * Illustrated landscape at dawn: sky glow, rising sun, three hill layers with tree lines,
 * a row of homes and the society's plot grid in the foreground. Pure SVG, no images.
 */
function Landscape() {
  const W = 1440;
  return (
    <div className="pointer-events-none absolute inset-0 -z-0" aria-hidden="true">
      {/* sky */}
      <div className="absolute inset-0 bg-[radial-gradient(120%_70%_at_75%_78%,#D4A03A55_0%,#28604F33_35%,transparent_65%),linear-gradient(180deg,#0C2621_0%,#12352E_55%,#1C4A40_100%)]" />
      {/* stars */}
      <svg className="layer-stars absolute inset-x-0 top-0 h-1/2 w-full" viewBox={`0 0 ${W} 400`} preserveAspectRatio="xMidYMid slice">
        {Array.from({ length: 40 }, (_, i) => (
          <circle key={i} cx={(i * 337) % W} cy={(i * 97) % 380} r={i % 5 === 0 ? 1.6 : 1} fill="#fff" opacity={0.15 + ((i * 13) % 50) / 100} className="twinkle" style={{ animationDelay: `${(i % 7) * 0.6}s` }} />
        ))}
      </svg>
      {/* sun */}
      <svg className="layer-sun absolute bottom-[26%] right-[14%] h-56 w-56 sm:h-72 sm:w-72" viewBox="0 0 200 200">
        <defs>
          <radialGradient id="sunglow">
            <stop offset="0%" stopColor="#F4C76A" stopOpacity="0.9" />
            <stop offset="35%" stopColor="#D4A03A" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#D4A03A" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="100" cy="100" r="100" fill="url(#sunglow)" />
        <circle cx="100" cy="100" r="34" fill="#F4C76A" />
      </svg>
      {/* far hills */}
      <svg className="layer-far absolute inset-x-0 bottom-[14%] w-full" viewBox={`0 0 ${W} 260`} preserveAspectRatio="none" style={{ height: '34%' }}>
        <path d={`M0 170 C 180 90 300 120 460 80 S 760 40 920 100 S 1220 60 ${W} 110 V260 H0Z`} fill="#28604F" opacity="0.55" />
      </svg>
      {/* mid hills with trees */}
      <svg className="layer-mid absolute inset-x-0 bottom-[6%] w-full" viewBox={`0 0 ${W} 260`} preserveAspectRatio="none" style={{ height: '32%' }}>
        <path d={`M0 160 C 220 100 380 150 560 120 S 900 70 1100 120 S 1340 110 ${W} 90 V260 H0Z`} fill="#1C4A40" />
        {[120, 170, 205, 650, 690, 1180, 1225, 1260, 1300].map((x, i) => (
          <g key={x} transform={`translate(${x} ${(i % 3) * 6 + 118})`}>
            <rect x="-2" y="18" width="4" height="12" fill="#12352E" />
            <path d="M0 -8 L13 20 H-13 Z" fill="#12352E" />
          </g>
        ))}
      </svg>
      {/* foreground: homes and plot grid */}
      <svg className="layer-near absolute inset-x-0 bottom-0 w-full" viewBox={`0 0 ${W} 220`} preserveAspectRatio="xMidYMax slice" style={{ height: '26%' }}>
        <path d={`M0 90 C 240 60 520 80 760 70 S 1200 50 ${W} 74 V220 H0Z`} fill="#12352E" />
        {/* homes */}
        {[90, 160, 230, 300, 980, 1050, 1120].map((x, i) => (
          <g key={x} transform={`translate(${x} ${66 - (i % 2) * 4})`}>
            <rect x="0" y="14" width="44" height="26" fill="#0C2621" />
            <path d="M-4 16 L22 -4 L48 16 Z" fill="#0C2621" />
            <rect x="8" y="22" width="8" height="8" fill="#D4A03A" opacity={i % 3 === 0 ? 0.9 : 0.5} className="window-glow" style={{ animationDelay: `${i * 0.7}s` }} />
            <rect x="26" y="24" width="9" height="16" fill="#1C4A40" />
          </g>
        ))}
        {/* plots */}
        {Array.from({ length: 26 }, (_, i) => (
          <rect key={i} x={430 + (i % 13) * 34} y={i < 13 ? 110 : 142} width="28" height="26" rx="3" fill={i % 7 === 3 ? '#D4A03A' : '#3E8E5E'} opacity={i % 5 === 1 ? 0.35 : 0.75} />
        ))}
        <rect x="0" y="178" width={W} height="42" fill="#F2F5F1" />
        <path d={`M0 180 C 360 160 1080 160 ${W} 180 V220 H0Z`} fill="#F2F5F1" />
      </svg>
    </div>
  );
}
