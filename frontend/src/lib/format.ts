/** Prisma Decimals arrive as strings. */
export const num = (v: string | number | null | undefined): number => (v === null || v === undefined || v === '' ? 0 : Number(v));

export function formatPKR(v: string | number | null | undefined, opts: { compact?: boolean } = {}): string {
  const n = num(v);
  if (opts.compact) {
    const abs = Math.abs(n);
    if (abs >= 10_000_000) return `Rs ${trim(n / 10_000_000)} crore`;
    if (abs >= 100_000) return `Rs ${trim(n / 100_000)} lakh`;
  }
  return `Rs ${n.toLocaleString('en-PK', { maximumFractionDigits: 2 })}`;
}

const trim = (n: number) => (Math.round(n * 100) / 100).toLocaleString('en-PK', { maximumFractionDigits: 2 });

/** Dates are calendar dates stored as UTC midnight — format in UTC so they never shift a day. */
export function formatDate(v: string | Date | null | undefined): string {
  if (!v) return '';
  return new Date(v).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

export function formatDateTime(v: string | Date | null | undefined): string {
  if (!v) return '';
  return new Date(v).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export const isoDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function plotSize(size: string | number, unit: string): string {
  const n = num(size);
  const u = unit === 'SQFT' ? 'sq ft' : unit.toLowerCase();
  return `${n} ${u}`;
}

export const humanize = (s: string) => s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, ' ');

export const ATTRIBUTE_LABEL: Record<string, string> = { CORNER: 'Corner', PARK_FACING: 'Park facing', BOULEVARD: 'Boulevard', MAIN_ROAD: 'Main road' };
export const MODE_LABEL: Record<string, string> = { CASH: 'Cash', BANK_TRANSFER: 'Bank transfer', CHEQUE: 'Cheque', ONLINE: 'Online' };

export function plotLabel(p: { plotNumber: string; block: { name: string; phase?: { name: string } } }): string {
  return `${p.block.phase ? p.block.phase.name + ', ' : ''}Block ${p.block.name}, Plot ${p.plotNumber}`;
}
