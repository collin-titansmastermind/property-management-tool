'use client';

import * as React from 'react';
import {
  AlertTriangle,
  Wrench,
  Home,
  TrendingDown,
  Clock,
} from 'lucide-react';
import type { Alert } from '@/lib/seed-data';
import { cn } from '@/lib/utils';

// ── Icon map ────────────────────────────────────────────────────────────────────

const ALERT_ICONS: Record<Alert['type'], React.ElementType> = {
  RENT_DELINQUENT: TrendingDown,
  LEASE_EXPIRING:  Clock,
  MAINTENANCE:     Wrench,
  VACANCY_HIGH:    Home,
  BUDGET_OVERRUN:  AlertTriangle,
};

// ── Severity border + icon color ────────────────────────────────────────────────

const SEVERITY_STYLES: Record<Alert['severity'], { border: string; icon: string; bg: string }> = {
  HIGH:   { border: 'border-l-[var(--danger)]',   icon: 'text-[var(--danger)]',   bg: 'bg-[var(--danger)]/5' },
  MEDIUM: { border: 'border-l-[var(--warning)]',  icon: 'text-[var(--warning)]',  bg: 'bg-[var(--warning)]/5' },
  LOW:    { border: 'border-l-[var(--info)]',      icon: 'text-[var(--info)]',     bg: 'bg-[var(--info)]/5' },
};

// ── Relative time formatter ─────────────────────────────────────────────────────

function relativeTime(iso: string): string {
  const delta = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(delta / 60_000);
  if (minutes < 1)  return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24)   return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

// ── Type label ──────────────────────────────────────────────────────────────────

const TYPE_LABELS: Record<Alert['type'], string> = {
  RENT_DELINQUENT: 'Delinquency',
  LEASE_EXPIRING:  'Lease',
  MAINTENANCE:     'Maintenance',
  VACANCY_HIGH:    'Vacancy',
  BUDGET_OVERRUN:  'Budget',
};

// ── Component ───────────────────────────────────────────────────────────────────

export interface AttentionCardProps {
  alert: Alert;
  className?: string;
  onClick?: () => void;
}

export function AttentionCard({ alert, className, onClick }: AttentionCardProps) {
  const severity = SEVERITY_STYLES[alert.severity];
  const Icon = ALERT_ICONS[alert.type];

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        // Layout
        'flex flex-col gap-2 rounded-lg border border-l-4 p-4 text-left',
        'min-w-[220px] max-w-[260px] shrink-0 snap-start',
        // Colors
        'bg-card border-border',
        severity.border,
        // Interaction
        'cursor-pointer transition-all duration-150',
        'hover:shadow-md hover:shadow-black/8 hover:-translate-y-0.5',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        className
      )}
      aria-label={`${alert.severity} alert: ${alert.message}`}
    >
      {/* Top row: icon + type badge */}
      <div className="flex items-center justify-between gap-2">
        <div className={cn('flex h-7 w-7 items-center justify-center rounded-md', severity.bg)}>
          <Icon className={cn('h-3.5 w-3.5', severity.icon)} aria-hidden="true" />
        </div>
        <span
          className={cn(
            'rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider',
            severity.bg,
            severity.icon,
          )}
        >
          {alert.severity}
        </span>
      </div>

      {/* Message */}
      <p className="line-clamp-2 text-sm font-medium leading-snug text-foreground">
        {alert.message}
      </p>

      {/* Footer: property + time */}
      <div className="flex items-center justify-between gap-2 mt-auto">
        <p className="truncate text-xs text-muted-foreground">
          {TYPE_LABELS[alert.type]} · {alert.propertyName}
        </p>
        <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">
          {relativeTime(alert.createdAt)}
        </span>
      </div>
    </button>
  );
}
