'use client';

import * as React from 'react';
import { Building2, Home, Layers, MapPin } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import type { Property } from '@/lib/seed-data';
import type { PropertyStatus } from './property-card';

// ── Types ─────────────────────────────────────────────────────────────────────

interface PropertyHeaderProps {
  property: Property;
  occupancyPct: number;
  monthlyNoi: number;
  status: PropertyStatus;
  className?: string;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function fmtCurrency(n: number): string {
  const abs = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${sign}$${(abs / 1_000).toFixed(0)}K`;
  return `${sign}$${abs.toLocaleString()}`;
}

const TYPE_CONFIG: Record<Property['type'], { label: string; icon: React.ElementType }> = {
  multifamily: { label: 'Multifamily', icon: Home },
  commercial: { label: 'Commercial', icon: Building2 },
  'mixed-use': { label: 'Mixed-Use', icon: Layers },
};

const STATUS_CONFIG: Record<PropertyStatus, { label: string; variant: 'success' | 'warning' | 'destructive' }> = {
  on_track: { label: 'On Track', variant: 'success' },
  needs_attention: { label: 'Needs Attention', variant: 'warning' },
  critical: { label: 'Critical', variant: 'destructive' },
};

// ── Metric pill ───────────────────────────────────────────────────────────────

function MetricPill({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-xs text-[var(--muted-foreground)]">{label}</span>
      <span className="font-mono text-sm font-semibold text-[var(--foreground)] tabular-nums">
        {value}
      </span>
    </div>
  );
}

function Dot() {
  return <span className="text-[var(--muted-foreground)] text-xs select-none">&middot;</span>;
}

// ── Component ─────────────────────────────────────────────────────────────────

export function PropertyHeader({
  property,
  occupancyPct,
  monthlyNoi,
  status,
  className,
}: PropertyHeaderProps) {
  const typeConfig = TYPE_CONFIG[property.type];
  const statusConfig = STATUS_CONFIG[status];
  const TypeIcon = typeConfig.icon;

  return (
    <div className={cn('space-y-2', className)}>
      {/* Top line: name + badges */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-xl font-semibold text-[var(--foreground)] leading-tight truncate">
            {property.name}
          </h1>
          <div className="flex items-center gap-1.5 mt-1 flex-wrap">
            <MapPin className="h-3.5 w-3.5 text-[var(--muted-foreground)] shrink-0" />
            <span className="text-sm text-[var(--muted-foreground)]">
              {property.address}, {property.city}, {property.state}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <Badge
            variant="outline"
            className="flex items-center gap-1 text-xs font-medium"
          >
            <TypeIcon className="h-3 w-3" />
            {typeConfig.label}
          </Badge>
          <Badge variant={statusConfig.variant} className="text-xs font-medium">
            {statusConfig.label}
          </Badge>
        </div>
      </div>

      {/* Metrics strip */}
      <div className="flex items-center gap-3 flex-wrap">
        <MetricPill label="Units" value={String(property.totalUnits)} />
        <Dot />
        <MetricPill
          label="Occupancy"
          value={`${occupancyPct.toFixed(1)}%`}
        />
        <Dot />
        <MetricPill label="Monthly NOI" value={fmtCurrency(monthlyNoi)} />
        <Dot />
        <MetricPill label="Current Value" value={fmtCurrency(property.currentValue)} />
      </div>
    </div>
  );
}
