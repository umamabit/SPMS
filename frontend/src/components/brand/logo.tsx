import { cx } from '@/components/ui';

/**
 * Brand mark: a society plan of four plots, one of which has grown into a leaf.
 * `tone="light"` is for dark backgrounds (hero, footer, sidebars).
 */
export function LogoMark({ className, tone = 'dark' }: { className?: string; tone?: 'dark' | 'light' }) {
  const bg = tone === 'dark' ? '#12352E' : '#F2F5F1';
  const plot = tone === 'dark' ? '#3E8E5E' : '#28604F';
  const road = tone === 'dark' ? '#12352E' : '#F2F5F1';
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <rect width="48" height="48" rx="12" fill={bg} />
      <rect x="9" y="9" width="13" height="13" rx="3" fill={plot} />
      <rect x="9" y="26" width="13" height="13" rx="3" fill={plot} />
      <rect x="26" y="26" width="13" height="13" rx="3" fill={plot} />
      {/* the fourth plot is a leaf */}
      <path d="M26.5 21.5C26.5 14 31.5 9 39 9c0 7.5-5 12.5-12.5 12.5Z" fill="#D4A03A" />
      <path d="M27.5 20.5 35 13" stroke={road} strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ name = 'Royal Orchard', tone = 'dark', className, compact }: { name?: string; tone?: 'dark' | 'light'; className?: string; compact?: boolean }) {
  // Three+ words: last word becomes a small subline ("Royal Orchard" → "Green Valley" / "RESIDENCIA"); otherwise one line.
  const words = name.split(' ');
  const first = words.length > 2 ? words.slice(0, -1).join(' ') : name;
  const second = words.length > 2 ? words[words.length - 1] : '';
  return (
    <span className={cx('inline-flex items-center gap-2.5', className)}>
      <LogoMark className={compact ? 'h-8 w-8 shrink-0' : 'h-10 w-10 shrink-0'} tone={tone === 'dark' ? 'dark' : 'light'} />
      <span className="flex flex-col leading-none">
        <span className={cx('font-display', compact ? 'text-base' : 'text-lg', tone === 'dark' ? 'text-pine' : 'text-white')}>{first}</span>
        {second && <span className={cx('mt-1 text-[10px] font-medium tracking-[0.25em]', tone === 'dark' ? 'text-gold-600' : 'text-gold')}>{second.toUpperCase()}</span>}
      </span>
    </span>
  );
}
