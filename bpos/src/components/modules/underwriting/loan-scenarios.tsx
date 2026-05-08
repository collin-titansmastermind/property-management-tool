'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';
import type { LoanScenario } from '@/lib/seed-data';

// ── Types ──────────────────────────────────────────────────────────────────────

interface LoanScenariosProps {
  scenarios: LoanScenario[];
}

// ── Helpers ────────────────────────────────────────────────────────────────────

function fmtCurrency(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(0)}K`;
  return `$${n.toLocaleString()}`;
}

function fmtPct(n: number, decimals = 2): string {
  return `${n.toFixed(decimals)}%`;
}

// ── Row types ──────────────────────────────────────────────────────────────────

interface RowDef {
  label: string;
  key: keyof LoanScenario;
  format: 'currency' | 'pct' | 'years' | 'dscr' | 'string';
  coloring?: (v: number) => string;
}

const ROWS: RowDef[] = [
  { label: 'Loan Amount',          key: 'loanAmount',        format: 'currency' },
  { label: 'Interest Rate',        key: 'rate',              format: 'pct' },
  { label: 'Amortization',         key: 'termYears',         format: 'years' },
  { label: 'LTV',                  key: 'ltv',               format: 'pct', coloring: (v) => v <= 65 ? 'text-[#22c97a]' : v <= 75 ? 'text-[#f5a623]' : 'text-[#e8504a]' },
  { label: 'Monthly Payment',      key: 'monthlyPayment',    format: 'currency' },
  { label: 'Annual Debt Service',  key: 'annualDebtService', format: 'currency' },
  { label: 'DSCR',                 key: 'dscr',              format: 'dscr', coloring: (v) => v >= 1.25 ? 'text-[#22c97a]' : v >= 1.0 ? 'text-[#f5a623]' : 'text-[#e8504a]' },
];

function formatValue(row: RowDef, scenario: LoanScenario): string {
  const v = scenario[row.key] as number;
  switch (row.format) {
    case 'currency': return fmtCurrency(v);
    case 'pct':      return fmtPct(v);
    case 'years':    return `${v} yrs`;
    case 'dscr':     return `${v.toFixed(2)}x`;
    default:         return String(v);
  }
}

// ── Component ──────────────────────────────────────────────────────────────────

export function LoanScenarios({ scenarios }: LoanScenariosProps) {
  return (
    <div className="space-y-4">
      <p className="text-sm text-[var(--muted-foreground)]">
        Side-by-side comparison of three common financing structures at different LTV levels.
      </p>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--border)]">
              <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[var(--muted-foreground)] w-44">
                Metric
              </th>
              {scenarios.map((s) => (
                <th
                  key={s.id}
                  className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-[var(--foreground)]"
                >
                  {s.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {ROWS.map((row, idx) => (
              <tr
                key={row.key}
                className={cn(
                  'transition-colors hover:bg-[var(--muted)]/20',
                  idx % 2 === 0 ? 'bg-[var(--background)]' : 'bg-[var(--muted)]/10'
                )}
              >
                <td className="px-4 py-3 font-medium text-[var(--foreground)]">
                  {row.label}
                </td>
                {scenarios.map((scenario) => {
                  const numVal = scenario[row.key] as number;
                  const colorClass = row.coloring ? row.coloring(numVal) : 'text-[var(--foreground)]';
                  return (
                    <td
                      key={scenario.id}
                      className={cn(
                        'px-4 py-3 text-right font-mono tabular-nums',
                        colorClass
                      )}
                    >
                      {formatValue(row, scenario)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* DSCR threshold legend */}
      <div className="flex items-center gap-5 rounded-lg border border-[var(--border)] bg-[var(--muted)]/30 px-4 py-3 text-xs text-[var(--muted-foreground)]">
        <span className="font-medium text-[var(--foreground)]">DSCR Guide:</span>
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-[#22c97a]" />
          ≥ 1.25x — Strong
        </span>
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-[#f5a623]" />
          1.0 – 1.24x — Marginal
        </span>
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-[#e8504a]" />
          &lt; 1.0x — Negative leverage
        </span>
      </div>
    </div>
  );
}
