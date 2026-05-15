'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';
import { FinancialTab } from '@/components/analytics/financial-tab';
import { OccupancyTab } from '@/components/analytics/occupancy-tab';
import { ComparisonsTab } from '@/components/analytics/comparisons-tab';
import { DelinquencyTab } from '@/components/analytics/delinquency-tab';

// ── Tab config ─────────────────────────────────────────────────────────────────

type TabId = 'financial' | 'occupancy' | 'comparisons' | 'delinquency';

const TABS: { id: TabId; label: string }[] = [
  { id: 'financial', label: 'Financial' },
  { id: 'occupancy', label: 'Occupancy' },
  { id: 'comparisons', label: 'Comparisons' },
  { id: 'delinquency', label: 'Delinquency' },
];

// ── Page ───────────────────────────────────────────────────────────────────────

export default function AnalyticsPage() {
  const [activeTab, setActiveTab] = React.useState<TabId>('financial');

  return (
    <div className="space-y-6">
      {/* ── Page Header ───────────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[var(--foreground)]">
            Analytics
          </h1>
          <p className="mt-0.5 text-sm text-[var(--muted-foreground)]">
            Portfolio performance insights and financial analysis
          </p>
        </div>
      </div>

      {/* ── Inline Tab Navigation ─────────────────────────────────────────────── */}
      <div className="border-b border-[var(--border)]">
        <nav
          className="-mb-px flex gap-0 overflow-x-auto"
          aria-label="Analytics sections"
          role="tablist"
        >
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={isActive}
                aria-controls={`panel-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'relative whitespace-nowrap px-5 py-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:ring-offset-1',
                  isActive
                    ? 'text-[var(--foreground)]'
                    : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
                )}
              >
                {tab.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 right-0 h-0.5 rounded-t-full bg-[var(--primary)]"
                  />
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* ── Tab Panels ────────────────────────────────────────────────────────── */}
      <div
        id={`panel-financial`}
        role="tabpanel"
        aria-labelledby="tab-financial"
        hidden={activeTab !== 'financial'}
      >
        {activeTab === 'financial' && <FinancialTab />}
      </div>

      <div
        id={`panel-occupancy`}
        role="tabpanel"
        aria-labelledby="tab-occupancy"
        hidden={activeTab !== 'occupancy'}
      >
        {activeTab === 'occupancy' && <OccupancyTab />}
      </div>

      <div
        id={`panel-comparisons`}
        role="tabpanel"
        aria-labelledby="tab-comparisons"
        hidden={activeTab !== 'comparisons'}
      >
        {activeTab === 'comparisons' && <ComparisonsTab />}
      </div>

      <div
        id={`panel-delinquency`}
        role="tabpanel"
        aria-labelledby="tab-delinquency"
        hidden={activeTab !== 'delinquency'}
      >
        {activeTab === 'delinquency' && <DelinquencyTab />}
      </div>
    </div>
  );
}
