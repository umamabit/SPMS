'use client';

import { BarChart3, Bell, BookOpen, ClipboardList, FileText, Inbox, LayoutDashboard, Map, Receipt, Settings, ShieldCheck, Users, Wallet } from 'lucide-react';
import { PortalShell } from '@/components/portal/shell';
import { SocietySwitcher } from '@/components/portal/society-switcher';

const NAV = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { href: '/admin/plots', label: 'Plots', icon: Map },
  { href: '/admin/bookings', label: 'Bookings', icon: BookOpen },
  { href: '/admin/customers', label: 'Customers', icon: Users },
  { href: '/admin/leads', label: 'Leads', icon: Inbox },
  { href: '/cashier', label: 'Collect payment', icon: Wallet },
  { href: '/admin/payments', label: 'Payments', icon: Receipt },
  { href: '/admin/reports', label: 'Reports', icon: BarChart3 },
  { href: '/admin/reminders', label: 'Reminders', icon: Bell, soon: true },
  { href: '/admin/structure', label: 'Phases & blocks', icon: ClipboardList },
  { href: '/admin/users', label: 'Staff accounts', icon: ShieldCheck },
  { href: '/admin/audit', label: 'Audit log', icon: FileText },
  { href: '/admin/settings', label: 'Settings', icon: Settings },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <PortalShell nav={NAV} portalName="Admin" header={<SocietySwitcher />}>
      {children}
    </PortalShell>
  );
}
