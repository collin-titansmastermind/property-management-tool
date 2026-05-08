import type { ReactNode } from 'react';
import { DashboardShell } from '@/components/layout/dashboard-shell';

/**
 * Dashboard shell layout — wraps all /dashboard/* routes.
 *
 * Auth enforcement is handled by proxy (src/proxy.ts).
 * The DashboardShell is a Client Component that provides a shared
 * UserProvider context for the Sidebar, Header, and all child pages.
 */
export default function DashboardLayout({ children }: { children: ReactNode }) {
  return <DashboardShell>{children}</DashboardShell>;
}
