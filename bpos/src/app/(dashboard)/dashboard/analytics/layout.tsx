'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

const TABS = [
  { label: 'Financial Overview', href: '/dashboard/analytics' },
  { label: 'P&L',               href: '/dashboard/analytics/pl' },
  { label: 'Occupancy',         href: '/dashboard/analytics/occupancy' },
  { label: 'Units',             href: '/dashboard/analytics/units' },
  { label: 'Compare',           href: '/dashboard/analytics/compare' },
  { label: 'Delinquency',       href: '/dashboard/analytics/delinquency' },
] as const;

export default function AnalyticsLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="space-y-6">
      {/* Tab bar */}
      <div className="border-b border-[var(--border)]">
        <nav
          className="-mb-px flex gap-1 overflow-x-auto"
          aria-label="Analytics tabs"
        >
          {TABS.map((tab) => {
            const isActive =
              tab.href === '/dashboard/analytics'
                ? pathname === '/dashboard/analytics'
                : pathname === tab.href || pathname.startsWith(tab.href + '/');

            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={cn(
                  'relative whitespace-nowrap px-4 py-3 text-sm font-medium transition-colors',
                  'hover:text-[#e8eaed]',
                  isActive
                    ? 'text-[#e8eaed]'
                    : 'text-[#8c939e]'
                )}
              >
                {tab.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 right-0 h-0.5 rounded-t-full bg-[#3d7fff]"
                  />
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      {children}
    </div>
  );
}
