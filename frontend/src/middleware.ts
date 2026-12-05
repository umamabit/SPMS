import { NextRequest, NextResponse } from 'next/server';

/**
 * UX-only route gate. Real enforcement is the backend's role guards — this just avoids
 * showing a portal shell to someone who will get 401/403 on every call.
 */
function roleFromToken(token: string | undefined): string | null {
  if (!token) return null;
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    if (payload.exp && payload.exp * 1000 < Date.now()) return null;
    return payload.role ?? null;
  } catch {
    return null;
  }
}

export function middleware(req: NextRequest) {
  const role = roleFromToken(req.cookies.get('spms_token')?.value);
  const { pathname } = req.nextUrl;
  const toLogin = () => NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(pathname)}`, req.url));

  if (pathname.startsWith('/admin')) {
    if (!role) return toLogin();
    if (role !== 'ADMIN') return NextResponse.redirect(new URL('/cashier', req.url));
  }
  if (pathname.startsWith('/cashier') || pathname.startsWith('/receipt')) {
    if (!role) return toLogin();
  }
  return NextResponse.next();
}

export const config = { matcher: ['/admin/:path*', '/cashier/:path*', '/receipt/:path*'] };
