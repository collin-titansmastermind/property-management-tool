'use client';

import * as React from 'react';
import { AlertTriangle, AlertCircle, Info } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { RiskFlag } from '@/lib/seed-data';

// ── Types ──────────────────────────────────────────────────────────────────────

interface RiskPanelProps {
  flags: RiskFlag[];
  className?: string;
}

// ── Severity config ────────────────────────────────────────────────────────────

const SEVERITY_CONFIG = {
  high: {
    icon: AlertTriangle,
    label: 'High',
    classes: 'border-[#e8504a]/30 bg-[#e8504a]/5 text-[#e8504a]',
    badge: 'bg-[#e8504a]/15 text-[#e8504a]',
    dot: 'bg-[#e8504a]',
  },
  medium: {
    icon: AlertCircle,
    label: 'Medium',
    classes: 'border-[#f5a623]/30 bg-[#f5a623]/5 text-[#f5a623]',
    badge: 'bg-[#f5a623]/15 text-[#f5a623]',
    dot: 'bg-[#f5a623]',
  },
  low: {
    icon: Info,
    label: 'Low',
    classes: 'border-[#3d7fff]/20 bg-[#3d7fff]/5 text-[#3d7fff]',
    badge: 'bg-[#3d7fff]/15 text-[#3d7fff]',
    dot: 'bg-[#3d7fff]',
  },
} as const;

// ── Component ──────────────────────────────────────────────────────────────────

export function RiskPanel({ flags, className }: RiskPanelProps) {
  const highCount = flags.filter((f) => f.severity === 'high').length;
  const medCount = flags.filter((f) => f.severity === 'medium').length;
  const lowCount = flags.filter((f) => f.severity === 'low').length;

  if (flags.length === 0) {
    return (
      <div className={cn('rounded-lg border border-[var(--border)] bg-[var(--card)] p-4', className)}>
        <div className="flex items-center gap-2 mb-3">
          <AlertTriangle className="h-4 w-4 text-[var(--muted-foreground)]" />
          <h3 className="text-sm font-semibold text-[var(--foreground)]">Risk Flags</h3>
        </div>
        <p className="text-xs text-[#22c97a]">No risk flags identified.</p>
      </div>
    );
  }

  return (
    <div className={cn('rounded-lg border border-[var(--border)] bg-[var(--card)] p-4 space-y-3', className)}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-[#f5a623]" />
          <h3 className="text-sm font-semibold text-[var(--foreground)]">Risk Flags</h3>
        </div>
        <div className="flex items-center gap-2">
          {highCount > 0 && (
            <span className="rounded-full bg-[#e8504a]/15 px-2 py-0.5 text-xs font-medium text-[#e8504a]">
              {highCount} High
            </span>
          )}
          {medCount > 0 && (
            <span className="rounded-full bg-[#f5a623]/15 px-2 py-0.5 text-xs font-medium text-[#f5a623]">
              {medCount} Med
            </span>
          )}
          {lowCount > 0 && (
            <span className="rounded-full bg-[#3d7fff]/15 px-2 py-0.5 text-xs font-medium text-[#3d7fff]">
              {lowCount} Low
            </span>
          )}
        </div>
      </div>

      {/* Flags list — sorted by severity */}
      <ul className="space-y-2">
        {[...flags]
          .sort((a, b) => {
            const order = { high: 0, medium: 1, low: 2 };
            return order[a.severity] - order[b.severity];
          })
          .map((flag) => {
            const config = SEVERITY_CONFIG[flag.severity];
            const Icon = config.icon;
            return (
              <li
                key={flag.id}
                className={cn(
                  'flex items-start gap-2.5 rounded-md border px-3 py-2.5',
                  config.classes
                )}
              >
                <Icon className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium leading-snug text-[var(--foreground)]">
                    {flag.label}
                  </p>
                  <span
                    className={cn(
                      'mt-1 inline-block rounded-full px-1.5 py-px text-[10px] font-medium',
                      config.badge
                    )}
                  >
                    {flag.category}
                  </span>
                </div>
              </li>
            );
          })}
      </ul>
    </div>
  );
}
