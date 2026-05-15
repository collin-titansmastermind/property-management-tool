'use client';

import { useState, useCallback } from 'react';
import type { ReactNode } from 'react';
import { UserProvider } from '@/contexts/user-context';
import { Sidebar } from '@/components/layout/sidebar';
import { Header } from '@/components/layout/header';
import { Toaster } from '@/components/ui/sonner';

/**
 * Client-side dashboard shell wrapping all authenticated dashboard routes.
 *
 * Responsibilities:
 * - Provides UserProvider so user/profile state is loaded once and shared
 *   across Sidebar, Header, and all child route components.
 * - Manages mobile drawer open/close state and threads it to Sidebar + Header.
 * - Applies theme-aware background and ensures the content area scrolls
 *   independently of the sidebar.
 */
export function DashboardShell({ children }: { children: ReactNode }) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const openMobileNav = useCallback(() => setMobileNavOpen(true), []);
  const closeMobileNav = useCallback(() => setMobileNavOpen(false), []);

  return (
    <UserProvider>
      <div className="flex h-screen overflow-hidden bg-background">
        {/* Sidebar handles both desktop fixed rail and mobile off-canvas drawer */}
        <Sidebar
          mobileOpen={mobileNavOpen}
          onMobileClose={closeMobileNav}
        />

        {/* Main content column */}
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <Header onMenuClick={openMobileNav} />

          <main
            className="flex-1 overflow-y-auto p-4 sm:p-6"
            id="main-content"
          >
            {children}
          </main>
        </div>
      </div>
      <Toaster />
    </UserProvider>
  );
}
