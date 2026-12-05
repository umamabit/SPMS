import { headers } from 'next/headers';

/**
 * Where server-side pages reach the API. Locally BACKEND_URL points at the NestJS dev server.
 * On Netlify the API is a function on this same site, so use the address the visitor requested.
 */
async function apiBase(): Promise<string> {
  if (process.env.BACKEND_URL) return process.env.BACKEND_URL;
  const h = await headers();
  const host = h.get('x-forwarded-host') ?? h.get('host');
  if (!host) return 'http://localhost:4000';
  const proto = h.get('x-forwarded-proto') ?? (host.startsWith('localhost') ? 'http' : 'https');
  return `${proto}://${host}`;
}

/** Server-side fetch for public pages. Short revalidation keeps availability close to live. */
export async function publicGet<T>(path: string, query?: Record<string, string | undefined>): Promise<T> {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(query ?? {})) if (v) p.set(k, v);
  const res = await fetch(`${await apiBase()}/api/public${path}${p.size ? `?${p}` : ''}`, { next: { revalidate: 15 } });
  if (res.status === 404) throw new NotFound();
  if (!res.ok) throw new Error(`API ${path} failed: ${res.status}`);
  return res.json();
}

export class NotFound extends Error {}
