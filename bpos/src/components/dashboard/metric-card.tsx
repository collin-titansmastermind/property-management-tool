'use client';

import * as React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';

// ── Types ───────────────────────────────────────────────────────────────────────

export interface MetricCardProps {
  title: string;
  value: string;
  subtitle?: string;
  delta?: {
    value: number;
    label?: string;
  };
  visual?: React.ReactNode;
  footer?: React.ReactNode;
  isLoading?: boolean;
  className?: string;
  children?: React.ReactNode;
}

// ── Component ───────────────────────────────────────────────────────────────────

export function MetricCard({
  title,
  value,
  subtitle,
  delta,
  visual,
  footer,
  isLoading = false,
  className,
  children,
}: MetricCardProps) {
  const isPositive = delta ? delta.value >= 0 : null;

  if (isLoading) {
    return (
      <div
        className={cn(
          'rounded-xl border border-border bg-card p-5',
          className
        )}
        aria-busy="true"
        aria-label={`Loading ${title}`}
      >
        <div className="space-y-3">
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="h-9 w-36" />
          <Skeleton className="h-3 w-20" />
          <Skeleton className="mt-4 h-20 w-full rounded-lg" />
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'rounded-xl border border-border bg-card p-5 flex flex-col gap-3',
        className
      )}
    >
      {/* Header row: title + delta */}
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          {title}
        </p>
        {delta !== undefined && (
          <div
            className={cn(
              'flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold',
              isPositive
                ? 'bg-[var(--success)]/10 text-[var(--success)]'
                : 'bg-[var(--danger)]/10 text-[var(--danger)]'
            )}
          >
            {isPositive ? (
              <TrendingUp className="h-3 w-3" aria-hidden="true" />
            ) : (
              <TrendingDown className="h-3 w-3" aria-hidden="true" />
            )}
            <span>
              {isPositive ? '+' : ''}
              {delta.value.toFixed(1)}%
              {delta.label ? ` ${delta.label}` : ''}
            </span>
          </div>
        )}
      </div>

      {/* Main value */}
      <div>
        <p className="font-mono text-3xl font-semibold leading-none tabular-nums text-foreground">
          {value}
        </p>
        {subtitle && (
          <p className="mt-1.5 text-xs text-muted-foreground">{subtitle}</p>
        )}
      </div>

      {/* Visual slot (sparkline, gauge, chart, etc.) */}
      {visual && <div className="flex-1">{visual}</div>}

      {/* Children slot for custom content */}
      {children && <div className="flex-1">{children}</div>}

      {/* Footer */}
      {footer && (
        <div className="border-t border-border pt-3">
          {footer}
        </div>
      )}
    </div>
  );
}
