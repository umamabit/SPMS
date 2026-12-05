'use client';

import { LogOut, Menu, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createContext, useContext, useEffect, useState } from 'react';
import { Logo } from '@/components/brand/logo';
import { cx } from '@/components/ui';
import { api } from '@/lib/api';
import type { User } from '@/lib/types';

export interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  exact?: boolean;
  /** Planned feature: page exists as a preview only. */
  soon?: boolean;
}

const UserContext = createContext<User | null>(null);
export const useCurrentUser = () => useContext(UserContext);

/** `adminNav` is appended to the menu only when the signed-in user is an admin. */
export function PortalShell({ nav: baseNav, adminNav, portalName, header, children }: { nav: NavItem[]; adminNav?: NavItem; portalName: string; header?: React.ReactNode; children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    api<User>('/auth/me').then(setUser).catch(() => undefined);
  }, []);
  useEffect(() => setOpen(false), [pathname]);
  const nav = adminNav && user?.role === 'ADMIN' ? [...baseNav, adminNav] : baseNav;

  async function logout() {
    await api('/auth/logout', { method: 'POST' });
    router.replace('/login');
    router.refresh();
  }

  const active = (n: NavItem) => (n.exact ? pathname === n.href : pathname === n.href || pathname.startsWith(n.href + '/'));

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="shrink-0 px-5 py-5">
        <Link href="/" aria-label="Royal Orchard website">
          <Logo tone="light" compact />
        </Link>
        <p className="mt-3 text-xs text-pine-100/70">{portalName}</p>
        {header}
      </div>
      <nav className="min-h-0 flex-1 space-y-0.5 overflow-y-auto px-3 pb-2 [scrollbar-color:rgba(255,255,255,0.25)_transparent] [scrollbar-width:thin]" aria-label={portalName}>
        {nav.map((n) => (
          <Link
            key={n.href}
            href={n.href}
            aria-current={active(n) ? 'page' : undefined}
            className={cx('flex items-center gap-3 rounded-md px-3 py-2 text-sm', active(n) ? 'bg-white/10 font-medium text-white' : 'text-pine-100/80 hover:bg-white/5 hover:text-white')}
          >
            <n.icon className="h-4 w-4" />
            {n.label}
            {n.soon && <span className="ml-auto rounded bg-gold/20 px-1.5 py-0.5 text-[10px] font-medium text-gold">Soon</span>}
          </Link>
        ))}
      </nav>
      <div className="shrink-0 border-t border-white/10 px-5 py-4 text-sm">
        {user && (
          <>
            <p className="font-medium text-white">{user.name}</p>
            <p className="text-xs text-pine-100/70">{user.role === 'ADMIN' ? 'Administrator' : 'Cashier'}</p>
          </>
        )}
        <button onClick={logout} className="mt-3 flex items-center gap-2 text-pine-100/80 hover:text-white">
          <LogOut className="h-4 w-4" /> Sign out
        </button>
      </div>
    </div>
  );

  return (
    <UserContext.Provider value={user}>
      <div className="min-h-screen bg-slate-50">
        <aside className="no-print fixed inset-y-0 left-0 hidden w-60 bg-pine lg:block">{sidebar}</aside>
        <div className="no-print sticky top-0 z-20 flex h-14 items-center justify-between bg-pine px-4 lg:hidden">
          <span className="font-display text-white">{portalName}</span>
          <button onClick={() => setOpen(true)} className="p-2 text-white" aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </button>
        </div>
        {open && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <div className="absolute inset-0 bg-slate-900/40" onClick={() => setOpen(false)} />
            <aside className="absolute inset-y-0 left-0 w-64 bg-pine">
              <button onClick={() => setOpen(false)} className="absolute right-3 top-4 p-1 text-white" aria-label="Close menu">
                <X className="h-5 w-5" />
              </button>
              {sidebar}
            </aside>
          </div>
        )}
        <main className="px-4 py-6 lg:ml-60 lg:px-8">{children}</main>
      </div>
    </UserContext.Provider>
  );
}
