'use client';

import * as React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { DealCard } from './deal-card';
import type { Deal } from '@/lib/seed-data';

// ── Types ──────────────────────────────────────────────────────────────────────

export interface PipelineColumnProps {
  id: string;
  label: string;
  color: string;       // hex color for the accent dot / header
  deals: Deal[];
  className?: string;
}

// ── Component ──────────────────────────────────────────────────────────────────

export function PipelineColumn({ id, label, color, deals, className }: PipelineColumnProps) {
  return (
    <div
      className={cn(
        'flex flex-col rounded-xl border border-[var(--border)] bg-[var(--muted)]/40',
        'min-w-[280px] max-w-[320px] w-[300px] shrink-0',
        className
      )}
    >
      {/* Column header */}
      <div className="flex items-center gap-2.5 px-4 py-3 border-b border-[var(--border)] shrink-0">
        {/* Color indicator dot */}
        <span
          className="h-2.5 w-2.5 rounded-full shrink-0"
          style={{ backgroundColor: color }}
          aria-hidden
        />
        <h3 className="text-sm font-semibold text-[var(--foreground)] flex-1 leading-none">
          {label}
        </h3>
        {/* Deal count badge */}
        <span
          className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[11px] font-semibold"
          style={{ backgroundColor: `${color}22`, color }}
        >
          {deals.length}
        </span>
      </div>

      {/* Scrollable card list */}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2.5">
        <AnimatePresence>
          {deals.length === 0 ? (
            <motion.div
              key={`empty-${id}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex items-center justify-center py-10 text-xs text-[var(--muted-foreground)] italic"
            >
              No deals here
            </motion.div>
          ) : (
            deals.map((deal, i) => (
              <DealCard key={deal.id} deal={deal} index={i} />
            ))
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
