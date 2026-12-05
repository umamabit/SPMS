'use client';

import { createElement, useEffect, useRef, useState } from 'react';
import { cx } from '@/components/ui';

/** Sets data-visible on the wrapper the first time it scrolls into view; CSS in globals.css does the rest. */
export function Reveal({ children, className, as: Tag = 'div', delay = 0 }: { children: React.ReactNode; className?: string; as?: 'div' | 'section' | 'li' | 'figure'; delay?: number }) {
  const ref = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px -40px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return createElement(Tag, { ref, 'data-visible': visible, style: { '--reveal-delay': `${delay}ms` } as React.CSSProperties, className: cx('reveal', className) }, children);
}

/** Counts from 0 to `value` once visible. Renders the final value for no-JS and reduced motion. */
export function CountUp({ value, format = (n) => n.toLocaleString('en-PK'), duration = 1400 }: { value: number; format?: (n: number) => string; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(value);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    setShown(0);
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const tick = (t: number) => {
        const p = Math.min(1, (t - start) / duration);
        setShown(Math.round(value * (1 - Math.pow(1 - p, 3))));
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [value, duration]);
  return (
    <span ref={ref} className="num">
      {format(shown)}
    </span>
  );
}
