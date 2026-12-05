/**
 * Calendar dates (due dates, start dates) are stored as UTC midnight of that calendar day.
 * "Today" is the server's local calendar day expressed the same way, so a Karachi server
 * flips to the next day at local midnight rather than at 05:00.
 */
export function todayUtc(now = new Date()): Date {
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

export function daysBetween(from: Date, to: Date): number {
  return Math.floor((to.getTime() - from.getTime()) / 86_400_000);
}

/** Parse 'YYYY-MM-DD' (or ISO) into a UTC-midnight Date. */
export function parseDate(s: string | Date): Date {
  const d = new Date(s);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

/** Local-time [start, end) of the calendar day containing `d` — for "today's collections" style timestamp ranges. */
export function localDayRange(d = new Date()): { start: Date; end: Date } {
  const start = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  return { start, end: new Date(start.getTime() + 86_400_000) };
}
