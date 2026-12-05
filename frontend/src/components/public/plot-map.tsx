import Link from 'next/link';
import type { MapPhase } from '@/lib/public-data';

const FILL = { AVAILABLE: '#3E8E5E', BOOKED: '#D4A03A', UNAVAILABLE: '#B9C6BF' } as const;

/**
 * The society drawn as a site plan: one column per phase, blocks stacked inside it,
 * plots as tiles coloured by live availability. Available and booked plots link to their page.
 */
export function PlotMap({ phases, animate = false, tile = 22, className }: { phases: MapPhase[]; animate?: boolean; tile?: number; className?: string }) {
  const gap = 3;
  const cols = 4;
  const pad = 14;
  const blockLabel = 18;
  const road = 22;

  let x = road;
  let maxH = 0;
  let order = 0;
  const columns = phases.map((ph) => {
    const colW = cols * tile + (cols - 1) * gap + pad * 2;
    let y = road + 26;
    const blocks = ph.blocks.map((b) => {
      const rows = Math.max(1, Math.ceil(b.plots.length / cols));
      const h = blockLabel + rows * tile + (rows - 1) * gap + pad * 2;
      const block = { ...b, x, y, w: colW, h, plots: b.plots.map((p, i) => ({ ...p, px: x + pad + (i % cols) * (tile + gap), py: y + pad + blockLabel + Math.floor(i / cols) * (tile + gap), delay: order++ * 18 })) };
      y += h + road;
      return block;
    });
    const col = { ...ph, x, w: colW, blocks };
    x += colW + road;
    maxH = Math.max(maxH, y);
    return col;
  });
  const W = x, H = maxH;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} role="img" aria-label="Society map showing plot availability">
      <rect width={W} height={H} rx="14" fill="#E4ECE6" />
      {columns.map((c) => (
        <g key={c.id}>
          <text x={c.x + 2} y={road + 18} className="fill-pine" style={{ font: '600 12px "Public Sans", sans-serif' }}>
            {c.name}
          </text>
          {c.blocks.map((b) => (
            <g key={b.id}>
              <rect x={b.x} y={b.y} width={b.w} height={b.h} rx="8" fill="#F7FAF7" stroke="#CCD8D1" />
              <text x={b.x + 14} y={b.y + 22} fill="#4B635A" style={{ font: '500 11px "Public Sans", sans-serif' }}>
                Block {b.name}
              </text>
              {b.plots.map((p) => {
                const rect = (
                  <rect
                    x={p.px}
                    y={p.py}
                    width={tile}
                    height={tile}
                    rx="3"
                    fill={FILL[p.status]}
                    className={animate ? 'plot-tile' : undefined}
                    style={animate ? { animationDelay: `${p.delay}ms` } : undefined}
                  >
                    <title>{`Plot ${p.plotNumber}: ${p.status === 'UNAVAILABLE' ? 'sold' : p.status.toLowerCase()}`}</title>
                  </rect>
                );
                return p.status === 'UNAVAILABLE' ? (
                  <g key={p.id}>{rect}</g>
                ) : (
                  <Link key={p.id} href={`/plots/${p.id}`} aria-label={`Plot ${p.plotNumber}, ${p.status.toLowerCase()}`}>
                    {rect}
                  </Link>
                );
              })}
            </g>
          ))}
        </g>
      ))}
    </svg>
  );
}

export function MapLegend({ available, booked, total }: { available: number; booked: number; total: number }) {
  const item = (color: string, label: string) => (
    <span className="inline-flex items-center gap-1.5">
      <span className="h-3 w-3 rounded-sm" style={{ background: color }} aria-hidden />
      {label}
    </span>
  );
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
      {item(FILL.AVAILABLE, `${available} available`)}
      {item(FILL.BOOKED, `${booked} booked`)}
      {item(FILL.UNAVAILABLE, `${total - available - booked} sold`)}
    </div>
  );
}
