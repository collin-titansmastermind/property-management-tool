'use client';

import * as React from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Deal } from '@/lib/seed-data';

// ── Phase config ───────────────────────────────────────────────────────────────

export interface PhaseStep {
  id: string;
  label: string;
  statuses: Deal['status'][];
}

export const DEAL_PHASES: PhaseStep[] = [
  { id: 'screening',    label: 'Screening',    statuses: ['SCREENING'] },
  { id: 'underwriting', label: 'Underwriting', statuses: ['UNDERWRITING'] },
  { id: 'diligence',    label: 'Diligence',    statuses: ['DILIGENCE'] },
  { id: 'closing',      label: 'Closing',      statuses: ['LOI', 'PSA', 'CLOSED'] },
];

// ── Helpers ────────────────────────────────────────────────────────────────────

/** Returns the phase index (0-based) for a given deal status. */
export function getPhaseIndex(status: Deal['status']): number {
  const idx = DEAL_PHASES.findIndex((p) =>
    (p.statuses as string[]).includes(status)
  );
  return idx === -1 ? 0 : idx;
}

// ── Component ──────────────────────────────────────────────────────────────────

export interface PhaseStepperProps {
  currentStatus: Deal['status'];
  onStepClick?: (phaseId: string) => void;
}

export function PhaseStepper({ currentStatus, onStepClick }: PhaseStepperProps) {
  const currentIdx = getPhaseIndex(currentStatus);

  return (
    <nav aria-label="Deal phases" className="w-full">
      <ol className="flex items-center w-full">
        {DEAL_PHASES.map((phase, i) => {
          const isCompleted = i < currentIdx;
          const isCurrent   = i === currentIdx;
          const isFuture    = i > currentIdx;
          const isLast      = i === DEAL_PHASES.length - 1;

          return (
            <li key={phase.id} className="flex items-center flex-1 min-w-0">
              {/* Step button */}
              <button
                onClick={() => onStepClick?.(phase.id)}
                disabled={!onStepClick}
                className={cn(
                  'flex flex-col items-center gap-1.5 min-w-0 group',
                  'disabled:cursor-default',
                  !isFuture && onStepClick && 'cursor-pointer'
                )}
                aria-current={isCurrent ? 'step' : undefined}
              >
                {/* Circle indicator */}
                <span
                  className={cn(
                    'flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
                    'border-2 text-xs font-semibold transition-all duration-200',
                    isCompleted && 'border-[var(--primary)] bg-[var(--primary)] text-white',
                    isCurrent  && 'border-[var(--primary)] bg-[var(--primary)]/15 text-[var(--primary)] ring-2 ring-[var(--primary)]/25 ring-offset-2 ring-offset-[var(--background)]',
                    isFuture   && 'border-[var(--border)] bg-[var(--card)] text-[var(--muted-foreground)]'
                  )}
                >
                  {isCompleted ? (
                    <Check className="h-4 w-4" strokeWidth={2.5} />
                  ) : (
                    <span>{i + 1}</span>
                  )}
                </span>

                {/* Label */}
                <span
                  className={cn(
                    'text-xs font-medium truncate max-w-[80px] text-center leading-tight',
                    isCurrent   && 'text-[var(--primary)] font-semibold',
                    isCompleted && 'text-[var(--foreground)]',
                    isFuture    && 'text-[var(--muted-foreground)]'
                  )}
                >
                  {phase.label}
                </span>
              </button>

              {/* Connector line (not after the last step) */}
              {!isLast && (
                <div className="flex-1 mx-2 mb-5">
                  <div
                    className={cn(
                      'h-px w-full',
                      isCompleted
                        ? 'bg-[var(--primary)]'
                        : 'border-t border-dashed border-[var(--border)]'
                    )}
                  />
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
