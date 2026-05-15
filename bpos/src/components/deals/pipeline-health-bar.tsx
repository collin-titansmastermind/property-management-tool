'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';
import type { Deal } from '@/lib/seed-data';

// ── Helpers ────────────────────────────────────────────────────────────────────

const ACTIVE_STATUSES: Deal['status'][] = ['SCREENING', 'UNDERWRITING', 'DILIGENCE', 'LOI', 'PSA'];
const CLOSED_STATUSES: Deal['status'][] = ['CLOSED'];

function avgDaysInPipeline(deals: Deal[]): number {
  const active = deals.filter((d) => ACTIVE_STATUSES.includes(d.status));
  if (active.length === 0) return 0;
  const total = active.reduce((acc, d) => {
    const ms = Date.now() - new Date(d.createdAt).getTime();
    return acc + Math.floor(ms / 86_400_000);
  }, 0);
  return Math.round(total / active.length);
}

function conversionRate(deals: Deal[]): number {
  const total = deals.length;
  if (total === 0) return 0;
  const closed = deals.filter((d) => CLOSED_STATUSES.includes(d.status)).length;
  return Math.round((closed / total) * 100);
}

// ── Component ──────────────────────────────────────────────────────────────────

export interface PipelineHealthBarProps {
  deals: Deal[];
  className?: string;
}

export function PipelineHealthBar({ deals, className }: PipelineHealthBarProps) {
  const activeCount = deals.filter((d) => ACTIVE_STATUSES.includes(d.status)).length;
  const avgDays = avgDaysInPipeline(deals);
  const conversion = conversionRate(deals);

  const metrics = [
    { label: 'Pipeline', value: `${activeCount} active deal${activeCount !== 1 ? 's' : ''}` },
    { label: 'Avg time in phase', value: `${avgDays} days` },
    { label: 'Conversion rate', value: `${conversion}%` },
    { label: 'Total tracked', value: `${deals.length} deals` },
  ];

  return (
    <div
      className={cn(
        'flex flex-wrap items-center gap-x-4 gap-y-1 px-6 py-2.5',
        'border-b border-[var(--border)] bg-[var(--card)]/60',
        className
      )}
    >
      {metrics.map((m, i) => (
        <React.Fragment key={m.label}>
          <span className="text-xs text-[var(--muted-foreground)]">
            {m.label}:{' '}
            <span className="font-semibold text-[var(--foreground)] tabular-nums">
              {m.value}
            </span>
          </span>
          {i < metrics.length - 1 && (
            <span className="text-[var(--border)] select-none hidden sm:inline">·</span>
          )}
        </React.Fragment>
      ))}
    </div>
  );
}
