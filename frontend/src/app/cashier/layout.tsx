'use client';

import { CalendarCheck, LayoutDashboard, Search } from 'lucide-react';
import { PortalShell } from '@/components/portal/shell';

const NAV = [
  { href: '/cashier', label: 'Collect payment', icon: Search, exact: true },
  { href: '/cashier/today', label: 'My collections today', icon: CalendarCheck },
];

export default function CashierLayout({ children }: { children: React.ReactNode }) {
  return (
    <PortalShell nav={NAV} adminNav={{ href: '/admin', label: 'Back to admin', icon: LayoutDashboard }} portalName="Cash counter">
      <div className="mx-auto max-w-4xl">{children}</div>
    </PortalShell>
  );
}
