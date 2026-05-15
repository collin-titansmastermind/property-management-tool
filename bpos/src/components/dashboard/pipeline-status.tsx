'use client';

import * as React from 'react';
import { ArrowRight } from 'lucide-react';
import type { Deal } from '@/lib/seed-data';
import { MetricCard } from './metric-card';
import { cn } from '@/lib/utils';
import { DEAL_PHASES } from '@/lib/deal-phases';
import { fmtCurrency } from '@/lib/format';

// ── Phase config (active pipeline phases only, ordered for display) ──────────

const PIPELINE_PHASES = DEAL_PHASES.filter((p) =>
  ['SCREENING', 'UNDERWRITING', 'DILIGENCE', 'LOI'].includes(p.key)
);

// ── Segmented bar ───────────────────────────────────────────────────────────────

interface SegmentedBarProps {
  phases: Array<{ label: string; count: number; color: string }>;
  total: number;
}

function SegmentedBar({ phases, total }: SegmentedBarProps) {
  if (total === 0) {
    return (
      <div className="h-3 w-full rounded-full bg-muted" aria-label="No active deals" />
    );
  }

  return (
    <div
      className="flex h-3 w-full overflow-hidden rounded-full gap-0.5"
      role="img"
      aria-label="Deal pipeline distribution"
    >
      {phases
        .filter((p) => p.count > 0)
        .map((p, i) => {
          const width = (p.count / total) * 100;
          return (
            <div
              key={p.label}
              title={`${p.label}: ${p.count} deal${p.count !== 1 ? 's' : ''}`}
              style={{ width: `${width}%`, background: p.color, minWidth: width > 0 ? '6px' : 0 }}
              className={cn(
                'h-full transition-all',
                i === 0 && 'rounded-l-full',
                i === phases.filter((x) => x.count > 0).length - 1 && 'rounded-r-full'
              )}
            />
          );
        })}
    </div>
  );
}

// ── Phase legend dots ───────────────────────────────────────────────────────────

interface PhaseLegendProps {
  phases: Array<{ label: string; count: number; color: string }>;
}

function PhaseLegend({ phases }: PhaseLegendProps) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-2">
      {phases.map((p) => (
        <div key={p.label} className="flex items-center gap-1.5">
          <span
            className="h-2.5 w-2.5 rounded-full shrink-0"
            style={{ background: p.color }}
            aria-hidden="true"
          />
          <span className="text-xs text-muted-foreground">
            {p.label}:
          </span>
          <span className="font-mono text-xs font-semibold text-foreground tabular-nums">
            {p.count}
          </span>
        </div>
      ))}
    </div>
  );
}

// ── Props & Component ───────────────────────────────────────────────────────────

export interface PipelineStatusProps {
  deals: Deal[];
  isLoading?: boolean;
  onNavigate?: () => void;
  className?: string;
}

export function PipelineStatus({ deals, isLoading, onNavigate, className }: PipelineStatusProps) {
  const activeDeals = deals.filter(
    (d) => !['CLOSED', 'DEAD'].includes(d.status)
  );

  const phaseData = PIPELINE_PHASES.map((phase) => ({
    label: phase.label,
    count: activeDeals.filter((d) => d.status === phase.key).length,
    color: phase.color,
  }));

  const totalActive = phaseData.reduce((sum, p) => sum + p.count, 0);

  // Avg asking price for deals in pipeline
  const avgPrice =
    activeDeals.length > 0
      ? activeDeals.reduce((sum, d) => sum + d.askingPrice, 0) / activeDeals.length
      : 0;

  return (
    <MetricCard
      title="Deal Pipeline"
      value={String(totalActive)}
      subtitle={`Active deals · avg ${fmtCurrency(avgPrice)}`}
      isLoading={isLoading}
      className={cn('h-full', className)}
      visual={
        <div className="space-y-3">
          <SegmentedBar phases={phaseData} total={totalActive} />
          <PhaseLegend phases={phaseData} />
        </div>
      }
      footer={
        <button
          type="button"
          onClick={onNavigate}
          className={cn(
            'flex w-full items-center justify-between rounded-md px-0 py-0',
            'text-xs font-medium text-primary transition-colors',
            'hover:text-primary/80',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          )}
          aria-label="View all deals"
        >
          <span>View all deals</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      }
    />
  );
}
