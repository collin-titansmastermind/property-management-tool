'use client';

import * as React from 'react';
import { CheckCircle2, Circle, GripVertical } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { PlanGate } from '@/lib/seed-data';

// ── Types ───────────────────────────────────────────────────────────────────

interface GateChecklistProps {
  gates: PlanGate[];
  onToggle?: (gateId: string, isComplete: boolean) => void;
  readonly?: boolean;
  className?: string;
}

// ── Component ────────────────────────────────────────────────────────────────

export function GateChecklist({
  gates,
  onToggle,
  readonly = false,
  className,
}: GateChecklistProps) {
  const completedCount = gates.filter((g) => g.isComplete).length;

  return (
    <div className={cn('space-y-2', className)}>
      <div className="flex items-center justify-between mb-3">
        <p className="text-xs text-[var(--muted-foreground)]">
          {completedCount} of {gates.length} gates cleared
        </p>
        {completedCount === gates.length && gates.length > 0 && (
          <span className="text-xs font-medium text-[#22c97a]">All gates cleared</span>
        )}
      </div>

      {gates
        .slice()
        .sort((a, b) => a.order - b.order)
        .map((gate) => (
          <div
            key={gate.id}
            className={cn(
              'flex items-start gap-3 rounded-lg border p-3 transition-colors',
              gate.isComplete
                ? 'border-[#22c97a]/20 bg-[#22c97a]/5'
                : 'border-[var(--border)] bg-[var(--card)]',
              !readonly && 'cursor-pointer hover:bg-[var(--muted)]/40'
            )}
            onClick={() => {
              if (!readonly && onToggle) onToggle(gate.id, !gate.isComplete);
            }}
          >
            {/* Drag handle (visual only) */}
            <GripVertical className="h-4 w-4 text-[var(--muted-foreground)] opacity-30 shrink-0 mt-0.5" />

            {/* Order number */}
            <span className="text-xs font-mono font-semibold text-[var(--muted-foreground)] tabular-nums w-5 shrink-0 mt-0.5">
              {gate.order}
            </span>

            {/* Status icon */}
            <div className="shrink-0 mt-0.5">
              {gate.isComplete ? (
                <CheckCircle2 className="h-4 w-4 text-[#22c97a]" />
              ) : (
                <Circle className="h-4 w-4 text-[var(--muted-foreground)]" />
              )}
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
              <p
                className={cn(
                  'text-sm font-medium leading-tight',
                  gate.isComplete
                    ? 'text-[var(--foreground)]'
                    : 'text-[var(--foreground)]'
                )}
              >
                {gate.label}
              </p>
              <p className="text-xs text-[var(--muted-foreground)] mt-0.5 leading-relaxed">
                {gate.description}
              </p>
            </div>
          </div>
        ))}
    </div>
  );
}
