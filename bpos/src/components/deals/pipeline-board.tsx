'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { PipelineColumn } from './pipeline-column';
import type { Deal } from '@/lib/seed-data';
import { DEAL_PHASES, isArchivedPhase } from '@/lib/deal-phases';

// ── Constants ──────────────────────────────────────────────────────────────────

const ACTIVE_COLUMNS = [
  {
    id: 'SCREENING',
    label: DEAL_PHASES.find((p) => p.key === 'SCREENING')!.label,
    color: DEAL_PHASES.find((p) => p.key === 'SCREENING')!.color,
    statuses: ['SCREENING'] as Deal['status'][],
  },
  {
    id: 'UNDERWRITING',
    label: DEAL_PHASES.find((p) => p.key === 'UNDERWRITING')!.label,
    color: DEAL_PHASES.find((p) => p.key === 'UNDERWRITING')!.color,
    statuses: ['UNDERWRITING'] as Deal['status'][],
  },
  {
    id: 'DILIGENCE',
    label: DEAL_PHASES.find((p) => p.key === 'DILIGENCE')!.label,
    color: DEAL_PHASES.find((p) => p.key === 'DILIGENCE')!.color,
    statuses: ['DILIGENCE'] as Deal['status'][],
  },
  {
    id: 'LOI_PSA',
    label: 'LOI / PSA',
    color: DEAL_PHASES.find((p) => p.key === 'LOI')!.color,
    statuses: ['LOI', 'PSA'] as Deal['status'][],
  },
] as const;

// ── Types ──────────────────────────────────────────────────────────────────────

export interface PipelineBoardProps {
  deals: Deal[];
  showArchived: boolean;
}

// ── Component ──────────────────────────────────────────────────────────────────

export function PipelineBoard({ deals, showArchived }: PipelineBoardProps) {
  const router = useRouter();
  const activeDeals = deals.filter((d) => !isArchivedPhase(d.status));

  const archivedDeals = showArchived
    ? deals.filter((d) => isArchivedPhase(d.status))
    : [];

  return (
    <div className="flex flex-col h-full">
      {/* Active pipeline columns */}
      <div className="flex gap-4 px-6 py-4 overflow-x-auto flex-1 min-h-0">
        {ACTIVE_COLUMNS.map((col) => {
          const colDeals = activeDeals.filter((d) =>
            (col.statuses as readonly string[]).includes(d.status)
          );
          return (
            <motion.div
              key={col.id}
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.2, delay: ACTIVE_COLUMNS.indexOf(col) * 0.06 }}
              className="flex-shrink-0"
            >
              <PipelineColumn
                id={col.id}
                label={col.label}
                color={col.color}
                deals={colDeals}
                className="h-full"
              />
            </motion.div>
          );
        })}
      </div>

      {/* Archived section — only rendered when toggled */}
      {showArchived && archivedDeals.length > 0 && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.22 }}
          className="border-t border-[var(--border)] px-6 py-4"
        >
          <div className="mb-3 flex items-center gap-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
              Archived
            </h4>
            <span className="text-xs text-[var(--muted-foreground)]">
              ({archivedDeals.length})
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {archivedDeals.map((deal) => {
              const isClosed = deal.status === 'CLOSED';
              return (
                <div
                  key={deal.id}
                  className={
                    isClosed
                      ? 'opacity-80'
                      : 'opacity-50 [text-decoration:line-through]'
                  }
                >
                  <div
                    className="rounded-lg border border-[var(--border)] bg-[var(--card)] px-4 py-3 cursor-pointer hover:opacity-70 transition-opacity"
                    onClick={() => router.push(`/dashboard/screening/${deal.id}`)}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      {isClosed ? (
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-[#22c55e]/15 text-[#22c55e]">
                          Closed
                        </span>
                      ) : (
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-[var(--muted)] text-[var(--muted-foreground)]">
                          Dead
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-medium text-[var(--foreground)] truncate">
                      {deal.propertyAddress}
                    </p>
                    <p className="text-xs text-[var(--muted-foreground)] truncate">
                      {deal.city}, {deal.state}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>
      )}
    </div>
  );
}
