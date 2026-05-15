'use client';

import * as React from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { Building2, Users, Clock } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import type { Deal } from '@/lib/seed-data';

// ── Helpers ────────────────────────────────────────────────────────────────────

function fmtPrice(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(0)}K`;
  return `$${n.toLocaleString()}`;
}

function daysAgo(dateStr: string): number {
  const ms = Date.now() - new Date(dateStr).getTime();
  return Math.max(0, Math.floor(ms / 86_400_000));
}

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

// ── Component ──────────────────────────────────────────────────────────────────

export interface DealCardProps {
  deal: Deal;
  index?: number;
}

export function DealCard({ deal, index = 0 }: DealCardProps) {
  const router = useRouter();
  const days = daysAgo(deal.updatedAt);
  const initials = getInitials(deal.assignedTo);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, delay: index * 0.04 }}
      whileHover={{ scale: 1.01, boxShadow: '0 4px 16px 0 rgb(0 0 0 / 0.12)' }}
      onClick={() => router.push(`/dashboard/screening/${deal.id}`)}
      className={cn(
        'group relative cursor-pointer rounded-lg border border-[var(--border)]',
        'bg-[var(--card)] px-4 py-3.5 transition-shadow',
        'hover:border-[var(--ring)]/30'
      )}
    >
      {/* Property address */}
      <p className="text-sm font-semibold text-[var(--foreground)] leading-snug truncate pr-2">
        {deal.propertyAddress}
      </p>

      {/* City, State */}
      <p className="mt-0.5 text-xs text-[var(--muted-foreground)] truncate">
        {deal.city}, {deal.state}
      </p>

      {/* Metrics row */}
      <div className="mt-3 flex items-center gap-3 text-xs text-[var(--muted-foreground)]">
        <span className="flex items-center gap-1">
          <Building2 className="h-3 w-3 shrink-0" />
          <span>{deal.units} units</span>
        </span>
        <span className="text-[var(--border)]">·</span>
        <span className="font-mono tabular-nums text-[var(--foreground)] font-medium">
          {fmtPrice(deal.askingPrice)}
        </span>
      </div>

      {/* Bottom row: assignee + days in phase */}
      <div className="mt-3 flex items-center justify-between gap-2">
        {/* Assignee avatar + name */}
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            aria-hidden
            className={cn(
              'inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full',
              'bg-[var(--primary)]/15 text-[var(--primary)] text-[10px] font-semibold'
            )}
          >
            {initials}
          </span>
          <span className="text-xs text-[var(--muted-foreground)] truncate">
            {deal.assignedTo}
          </span>
        </div>

        {/* Days in phase */}
        <span className="flex items-center gap-1 text-[10px] text-[var(--muted-foreground)] shrink-0">
          <Clock className="h-3 w-3" />
          {days}d
        </span>
      </div>

      {/* Type badge */}
      <div className="mt-2.5">
        <Badge variant="secondary" className="text-[10px] px-2 py-0 h-4 font-normal">
          {deal.type}
        </Badge>
      </div>
    </motion.div>
  );
}
