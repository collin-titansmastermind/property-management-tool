'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Building2, Home, Layers, TrendingUp } from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import type { Property } from '@/lib/seed-data';

// ── Types ─────────────────────────────────────────────────────────────────────

export type PropertyStatus = 'on_track' | 'needs_attention' | 'critical';

export interface PropertyCardData {
  property: Property;
  occupancyPct: number;
  monthlyNoi: number;
  status: PropertyStatus;
  lastUpdated: string;
}

interface PropertyCardProps {
  data: PropertyCardData;
  index: number;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function fmtCurrency(n: number): string {
  const abs = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${sign}$${(abs / 1_000).toFixed(0)}K`;
  return `${sign}$${abs.toLocaleString()}`;
}

function fmtValue(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(0)}K`;
  return `$${n.toLocaleString()}`;
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

const TYPE_CONFIG: Record<Property['type'], { label: string; icon: React.ElementType; badge: string }> = {
  multifamily: {
    label: 'Multifamily',
    icon: Home,
    badge: 'bg-[#3d7fff]/10 text-[#3d7fff] border-[#3d7fff]/20',
  },
  commercial: {
    label: 'Commercial',
    icon: Building2,
    badge: 'bg-[#9b7aff]/10 text-[#9b7aff] border-[#9b7aff]/20',
  },
  'mixed-use': {
    label: 'Mixed-Use',
    icon: Layers,
    badge: 'bg-[#f5a623]/10 text-[#f5a623] border-[#f5a623]/20',
  },
};

const STATUS_CONFIG: Record<PropertyStatus, { label: string; dot: string; text: string }> = {
  on_track: {
    label: 'On Track',
    dot: 'bg-[#22c97a]',
    text: 'text-[#22c97a]',
  },
  needs_attention: {
    label: 'Needs Attention',
    dot: 'bg-[#f5a623]',
    text: 'text-[#f5a623]',
  },
  critical: {
    label: 'Critical',
    dot: 'bg-[#e8504a]',
    text: 'text-[#e8504a]',
  },
};

// ── Component ─────────────────────────────────────────────────────────────────

export function PropertyCard({ data, index }: PropertyCardProps) {
  const router = useRouter();
  const { property, occupancyPct, monthlyNoi, status, lastUpdated } = data;
  const typeConfig = TYPE_CONFIG[property.type];
  const statusConfig = STATUS_CONFIG[status];
  const TypeIcon = typeConfig.icon;

  function handleClick() {
    router.push(`/dashboard/tracking/${property.id}`);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleClick();
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05, ease: 'easeOut' }}
    >
      <Card
        role="button"
        tabIndex={0}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        className={cn(
          'cursor-pointer transition-all duration-200',
          'hover:shadow-md hover:-translate-y-0.5',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:ring-offset-2'
        )}
      >
        <CardContent className="p-5">
          {/* Top row: name + type badge */}
          <div className="flex items-start justify-between gap-3 mb-3">
            <div className="min-w-0 flex-1">
              <h3 className="font-semibold text-sm text-[var(--foreground)] leading-snug truncate">
                {property.name}
              </h3>
              <p className="text-xs text-[var(--muted-foreground)] mt-0.5 truncate">
                {property.city}, {property.state}
              </p>
            </div>
            <span
              className={cn(
                'inline-flex items-center gap-1 shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold',
                typeConfig.badge
              )}
            >
              <TypeIcon className="h-3 w-3" />
              {typeConfig.label}
            </span>
          </div>

          {/* Metrics row */}
          <div className="grid grid-cols-3 gap-2 mb-4">
            <div className="text-center p-2 rounded-md bg-[var(--muted)]/40">
              <p className="font-mono text-sm font-semibold text-[var(--foreground)] tabular-nums">
                {property.totalUnits}
              </p>
              <p className="text-[10px] text-[var(--muted-foreground)] mt-0.5">Units</p>
            </div>
            <div className="text-center p-2 rounded-md bg-[var(--muted)]/40">
              <p
                className={cn(
                  'font-mono text-sm font-semibold tabular-nums',
                  occupancyPct >= 90
                    ? 'text-[#22c97a]'
                    : occupancyPct >= 80
                    ? 'text-[#f5a623]'
                    : 'text-[#e8504a]'
                )}
              >
                {occupancyPct.toFixed(1)}%
              </p>
              <p className="text-[10px] text-[var(--muted-foreground)] mt-0.5">Occupancy</p>
            </div>
            <div className="text-center p-2 rounded-md bg-[var(--muted)]/40">
              <p className="font-mono text-sm font-semibold text-[var(--foreground)] tabular-nums">
                {fmtValue(property.currentValue)}
              </p>
              <p className="text-[10px] text-[var(--muted-foreground)] mt-0.5">Value</p>
            </div>
          </div>

          {/* NOI row */}
          <div className="flex items-center justify-between mb-3 px-1">
            <div className="flex items-center gap-1.5 text-[var(--muted-foreground)]">
              <TrendingUp className="h-3.5 w-3.5" />
              <span className="text-xs">Monthly NOI</span>
            </div>
            <span className="font-mono text-sm font-semibold text-[var(--foreground)] tabular-nums">
              {fmtCurrency(monthlyNoi)}
            </span>
          </div>

          {/* Footer: status + last updated */}
          <div className="flex items-center justify-between border-t border-[var(--border)] pt-3">
            <div className="flex items-center gap-1.5">
              <span className={cn('h-1.5 w-1.5 rounded-full', statusConfig.dot)} />
              <span className={cn('text-xs font-medium', statusConfig.text)}>
                {statusConfig.label}
              </span>
            </div>
            <span className="text-[10px] text-[var(--muted-foreground)]">
              Updated {timeAgo(lastUpdated)}
            </span>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
