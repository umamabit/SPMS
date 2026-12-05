import { Prisma } from '@prisma/client';

/** Convert a Prisma Decimal (or number/null) to a JS number. Values are at most 14 digits, safe for doubles. */
export function toNum(d: Prisma.Decimal | number | string | null | undefined): number {
  if (d === null || d === undefined) return 0;
  return typeof d === 'number' ? d : Number(d.toString());
}

/** Round to 2 decimals using integer paisa arithmetic. */
export function money(n: number): number {
  return Math.round(n * 100) / 100;
}
