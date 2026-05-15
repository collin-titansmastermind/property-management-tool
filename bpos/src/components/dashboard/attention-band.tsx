'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { motion, type Easing } from 'framer-motion';
import { CheckCircle2, ArrowRight } from 'lucide-react';
import type { Alert } from '@/lib/seed-data';
import { AttentionCard } from './attention-card';
import { cn } from '@/lib/utils';

// ── Constants ───────────────────────────────────────────────────────────────────

const MAX_VISIBLE = 5;

// ── Stagger animation variants ──────────────────────────────────────────────────

const containerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.06,
    },
  },
};

const EASE_OUT: Easing = 'easeOut';

const cardVariants = {
  hidden:  { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.25, ease: EASE_OUT } },
};

// ── Props ───────────────────────────────────────────────────────────────────────

export interface AttentionBandProps {
  alerts: Alert[];
  className?: string;
}

// ── Component ───────────────────────────────────────────────────────────────────

export function AttentionBand({ alerts, className }: AttentionBandProps) {
  const router = useRouter();

  // Sort: unread first, then by severity weight
  const severityWeight: Record<Alert['severity'], number> = { HIGH: 0, MEDIUM: 1, LOW: 2 };
  const sorted = [...alerts].sort((a, b) => {
    if (a.isRead !== b.isRead) return a.isRead ? 1 : -1;
    return severityWeight[a.severity] - severityWeight[b.severity];
  });

  const visible = sorted.slice(0, MAX_VISIBLE);
  const overflow = sorted.length - MAX_VISIBLE;

  // Empty / calm state
  if (alerts.length === 0) {
    return (
      <div
        className={cn(
          'flex items-center gap-3 rounded-lg border border-border bg-card px-5 py-4',
          className
        )}
      >
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--success)]/10">
          <CheckCircle2 className="h-4 w-4 text-[var(--success)]" aria-hidden="true" />
        </div>
        <div>
          <p className="text-sm font-semibold text-foreground">Portfolio on track.</p>
          <p className="text-xs text-muted-foreground">No items need attention right now.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn('space-y-2', className)}>
      {/* Band label */}
      <div className="flex items-center justify-between px-0.5">
        <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          Needs Attention
          <span className="ml-2 inline-flex h-4 w-4 items-center justify-center rounded-full bg-[var(--danger)] text-[10px] font-bold text-white">
            {alerts.filter((a) => !a.isRead).length || alerts.length}
          </span>
        </p>
      </div>

      {/* Scrollable card row */}
      <div
        className="relative"
        role="region"
        aria-label="Attention items"
      >
        <motion.div
          className={cn(
            'flex gap-3 overflow-x-auto pb-1',
            'snap-x snap-mandatory',
            // Hide scrollbar on non-hover (subtle UX)
            '[&::-webkit-scrollbar]:h-1.5',
          )}
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          {visible.map((alert) => (
            <motion.div key={alert.id} variants={cardVariants}>
              <AttentionCard
                alert={alert}
                onClick={() => {
                  router.push(`/dashboard/tracking/${alert.propertyId}`);
                }}
              />
            </motion.div>
          ))}

          {/* "View all" overflow button */}
          {overflow > 0 && (
            <motion.button
              variants={cardVariants}
              type="button"
              onClick={() => router.push('/dashboard/analytics')}
              className={cn(
                'flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border',
                'min-w-[160px] max-w-[160px] shrink-0 snap-start p-4',
                'text-muted-foreground transition-colors hover:border-primary hover:text-primary',
                'cursor-pointer',
              )}
              aria-label={`View all ${alerts.length} alerts`}
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted">
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </div>
              <span className="text-sm font-medium">
                View all ({alerts.length})
              </span>
            </motion.button>
          )}
        </motion.div>
      </div>
    </div>
  );
}
