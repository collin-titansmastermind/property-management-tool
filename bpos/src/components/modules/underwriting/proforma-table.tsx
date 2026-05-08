'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';
import type { ProformaYear } from '@/lib/seed-data';

// ── Types ──────────────────────────────────────────────────────────────────────

interface ProformaTableProps {
  data: ProformaYear[];
}

// ── Helpers ────────────────────────────────────────────────────────────────────

function fmtCurrency(n: number): string {
  const abs = Math.abs(n);
  if (abs >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (abs >= 1_000) return `$${(n / 1_000).toFixed(0)}K`;
  return `$${n.toLocaleString()}`;
}

function fmtDscr(n: number): string {
  return n.toFixed(2) + 'x';
}

// ── Row definition ─────────────────────────────────────────────────────────────

type RowKey = keyof Omit<ProformaYear, 'year'>;

interface ProformaRowDef {
  key: RowKey;
  label: string;
  isSubtotal?: boolean;
  isTotal?: boolean;
  isNegative?: boolean;
  format?: 'currency' | 'dscr';
  color?: 'success' | 'danger' | 'neutral';
}

const ROWS: ProformaRowDef[] = [
  { key: 'grossRent',         label: 'Gross Potential Rent',    format: 'currency' },
  { key: 'vacancy',           label: 'Vacancy Loss',            format: 'currency', isNegative: true, color: 'danger' },
  { key: 'effectiveRevenue',  label: 'Effective Gross Revenue', format: 'currency', isSubtotal: true },
  { key: 'operatingExpenses', label: 'Operating Expenses',      format: 'currency', isNegative: true, color: 'danger' },
  { key: 'noi',               label: 'Net Operating Income',    format: 'currency', isSubtotal: true, color: 'success' },
  { key: 'debtService',       label: 'Debt Service',            format: 'currency', isNegative: true, color: 'danger' },
  { key: 'cashFlow',          label: 'Cash Flow (After DS)',    format: 'currency', isTotal: true },
  { key: 'dscr',              label: 'DSCR',                    format: 'dscr' },
];

// ── Component ──────────────────────────────────────────────────────────────────

export function ProformaTable({ data }: ProformaTableProps) {
  if (!data || data.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-[var(--muted-foreground)]">
        No proforma data. Check your assumptions.
      </p>
    );
  }

  function formatValue(row: ProformaRowDef, year: ProformaYear): string {
    const raw = year[row.key] as number;
    const displayVal = row.isNegative ? -Math.abs(raw) : raw;
    if (row.format === 'dscr') return fmtDscr(raw);
    return fmtCurrency(displayVal);
  }

  function getValueColor(row: ProformaRowDef, year: ProformaYear): string {
    const raw = year[row.key] as number;
    if (row.color === 'success') return 'text-[#22c97a]';
    if (row.color === 'danger') return 'text-[#e8504a]';
    if (row.isTotal) {
      // cashFlow
      if (raw >= 0) return 'text-[#22c97a]';
      return 'text-[#e8504a]';
    }
    if (row.key === 'dscr') {
      if (raw >= 1.25) return 'text-[#22c97a]';
      if (raw >= 1.0) return 'text-[#f5a623]';
      return 'text-[#e8504a]';
    }
    return 'text-[var(--foreground)]';
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-[var(--border)]">
            <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-[var(--muted-foreground)] w-52">
              Line Item
            </th>
            {data.map((y) => (
              <th
                key={y.year}
                className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-[var(--muted-foreground)]"
              >
                Year {y.year}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--border)]">
          {ROWS.map((row) => (
            <tr
              key={row.key}
              className={cn(
                row.isSubtotal && 'bg-[var(--muted)]/30',
                row.isTotal && 'bg-[var(--muted)]/60 font-semibold',
                'hover:bg-[var(--muted)]/20 transition-colors'
              )}
            >
              <td
                className={cn(
                  'px-4 py-2.5 text-[var(--foreground)]',
                  (row.isSubtotal || row.isTotal) && 'font-medium',
                  row.isNegative && 'pl-8 text-[var(--muted-foreground)]'
                )}
              >
                {row.isNegative && (
                  <span className="mr-1 text-[var(--muted-foreground)]">—</span>
                )}
                {row.label}
              </td>
              {data.map((year) => (
                <td
                  key={year.year}
                  className={cn(
                    'px-4 py-2.5 text-right font-mono tabular-nums',
                    getValueColor(row, year)
                  )}
                >
                  {formatValue(row, year)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
