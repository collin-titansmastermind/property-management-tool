'use client';

import * as React from 'react';
import { CheckCircle2, XCircle, MinusCircle, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ScreeningCriterion } from '@/lib/seed-data';

// ── Types ──────────────────────────────────────────────────────────────────────

export interface ScreeningCriteriaProps {
  criteria: ScreeningCriterion[];
  onChange: (updated: ScreeningCriterion[]) => void;
  disabled?: boolean;
}

// ── Pass/Fail icon ─────────────────────────────────────────────────────────────

function PassIcon({ pass }: { pass: boolean | null }) {
  if (pass === true) {
    return <CheckCircle2 className="h-4 w-4 text-[#22c97a] shrink-0" />;
  }
  if (pass === false) {
    return <XCircle className="h-4 w-4 text-[#e8504a] shrink-0" />;
  }
  return <MinusCircle className="h-4 w-4 text-[var(--muted-foreground)] shrink-0" />;
}

// ── Pass toggle button ─────────────────────────────────────────────────────────

function PassToggle({
  pass,
  onChange,
  disabled,
}: {
  pass: boolean | null;
  onChange: (pass: boolean | null) => void;
  disabled: boolean;
}) {
  function cycle() {
    if (pass === null) onChange(true);
    else if (pass === true) onChange(false);
    else onChange(null);
  }

  return (
    <button
      type="button"
      onClick={cycle}
      disabled={disabled}
      title={pass === null ? 'Not evaluated' : pass ? 'Pass' : 'Fail'}
      className={cn(
        'flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]',
        disabled && 'pointer-events-none opacity-50',
        pass === true && 'bg-[#22c97a]/10 text-[#22c97a] hover:bg-[#22c97a]/20',
        pass === false && 'bg-[#e8504a]/10 text-[#e8504a] hover:bg-[#e8504a]/20',
        pass === null && 'bg-[var(--muted)] text-[var(--muted-foreground)] hover:bg-[var(--border)]'
      )}
    >
      <PassIcon pass={pass} />
      <span>{pass === null ? 'Pending' : pass ? 'Pass' : 'Fail'}</span>
      {!disabled && (
        <ChevronDown className="h-3 w-3 opacity-50" />
      )}
    </button>
  );
}

// ── Summary bar ────────────────────────────────────────────────────────────────

function CriteriaSummary({ criteria }: { criteria: ScreeningCriterion[] }) {
  const passed = criteria.filter((c) => c.pass === true).length;
  const failed = criteria.filter((c) => c.pass === false).length;
  const pending = criteria.filter((c) => c.pass === null).length;
  const total = criteria.length;

  return (
    <div className="flex items-center gap-4 rounded-lg border border-[var(--border)] bg-[var(--muted)]/40 px-4 py-3">
      <div className="flex items-center gap-1.5">
        <CheckCircle2 className="h-3.5 w-3.5 text-[#22c97a]" />
        <span className="text-sm font-medium text-[#22c97a] tabular-nums">{passed}</span>
        <span className="text-xs text-[var(--muted-foreground)]">passed</span>
      </div>
      <div className="flex items-center gap-1.5">
        <XCircle className="h-3.5 w-3.5 text-[#e8504a]" />
        <span className="text-sm font-medium text-[#e8504a] tabular-nums">{failed}</span>
        <span className="text-xs text-[var(--muted-foreground)]">failed</span>
      </div>
      <div className="flex items-center gap-1.5">
        <MinusCircle className="h-3.5 w-3.5 text-[var(--muted-foreground)]" />
        <span className="text-sm font-medium text-[var(--foreground)] tabular-nums">{pending}</span>
        <span className="text-xs text-[var(--muted-foreground)]">pending</span>
      </div>
      <div className="ml-auto text-xs text-[var(--muted-foreground)]">
        {total} criteria total
      </div>
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────────

export function ScreeningCriteria({ criteria, onChange, disabled = false }: ScreeningCriteriaProps) {
  function updateCriterion(key: string, updates: Partial<ScreeningCriterion>) {
    onChange(
      criteria.map((c) => (c.key === key ? { ...c, ...updates } : c))
    );
  }

  return (
    <div className="space-y-4">
      <CriteriaSummary criteria={criteria} />

      <div className="overflow-hidden rounded-lg border border-[var(--border)]">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--muted)]/50">
              <th className="px-4 py-2.5 text-left text-xs font-medium uppercase tracking-wider text-[var(--muted-foreground)]">
                Criterion
              </th>
              <th className="px-4 py-2.5 text-left text-xs font-medium uppercase tracking-wider text-[var(--muted-foreground)] w-52">
                Value
              </th>
              <th className="px-4 py-2.5 text-left text-xs font-medium uppercase tracking-wider text-[var(--muted-foreground)] w-32">
                Result
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {criteria.map((criterion, idx) => (
              <tr
                key={criterion.key}
                className={cn(
                  'transition-colors',
                  idx % 2 === 0 ? 'bg-[var(--background)]' : 'bg-[var(--muted)]/20',
                  'hover:bg-[var(--muted)]/40'
                )}
              >
                <td className="px-4 py-3 font-medium text-[var(--foreground)]">
                  {criterion.label}
                </td>
                <td className="px-4 py-3">
                  <input
                    type="text"
                    value={criterion.value}
                    disabled={disabled}
                    onChange={(e) =>
                      updateCriterion(criterion.key, { value: e.target.value })
                    }
                    className={cn(
                      'w-full rounded-md border border-[var(--border)] bg-[var(--input)]',
                      'px-2.5 py-1.5 text-sm font-mono text-[var(--foreground)]',
                      'focus:outline-none focus:ring-1 focus:ring-[var(--ring)]',
                      'disabled:opacity-60 disabled:cursor-not-allowed',
                      'transition-colors'
                    )}
                  />
                </td>
                <td className="px-4 py-3">
                  <PassToggle
                    pass={criterion.pass}
                    onChange={(pass) => updateCriterion(criterion.key, { pass })}
                    disabled={disabled}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
