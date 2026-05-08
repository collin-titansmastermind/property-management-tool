'use client';

import type { ReactNode } from 'react';
import { UserProvider } from '@/contexts/user-context';
import { Sidebar } from '@/components/layout/sidebar';
import { Header } from '@/components/layout/header';

/**
 * Client-side dashboard shell that wraps children with the UserProvider.
 * This ensures user/profile state is loaded once and shared across
 * the Sidebar, Header, and all child components.
 */
export function DashboardShell({ children }: { children: ReactNode }) {
  return (
    <UserProvider>
      <div className="flex h-screen overflow-hidden bg-[#0d0f12]">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <Header />
          <main className="flex-1 overflow-y-auto p-4 sm:p-6">
            {children}
          </main>
        </div>
      </div>
    </UserProvider>
  );
}
