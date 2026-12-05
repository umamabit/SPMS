const FUNCTION_PREFIX = '/.netlify/functions/api';

/** Netlify rewrites /api/* to /.netlify/functions/api/*; the app's routes live under /api. */
export function toAppPath(path: string): string {
  if (path.startsWith(FUNCTION_PREFIX)) path = path.slice(FUNCTION_PREFIX.length) || '/';
  return path.startsWith('/api') ? path : `/api${path.startsWith('/') ? '' : '/'}${path}`;
}
