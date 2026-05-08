'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';
import { VarianceBadge } from '@/components/shared/variance-badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { TrackingLineItem } from '@/lib/seed-data';

// ── Types ───────────────────────────────────────────────────────────────────

interface BudgetActualsTableProps {
  items: TrackingLineItem[];
  className?: string;
}

// ── Helpers ─────────────────────────────────────────────────────────────────

function fmtCurrency(n: number): string {
  const abs = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${sign}$${(abs / 1_000).toFixed(0)}K`;
  return `${sign}$${abs.toLocaleString()}`;
}

interface SectionSummary {
  annualBudget: number;
  mtdActual: number;
  ytdActual: number;
  ytdBudget: number;
  varianceDollar: number;
}

function sectionTotals(items: TrackingLineItem[]): SectionSummary {
  return items.reduce(
    (acc, item) => ({
      annualBudget: acc.annualBudget + item.annualBudget,
      mtdActual: acc.mtdActual + item.mtdActual,
      ytdActual: acc.ytdActual + item.ytdActual,
      ytdBudget: acc.ytdBudget + item.ytdBudget,
      varianceDollar: acc.varianceDollar + item.varianceDollar,
    }),
    { annualBudget: 0, mtdActual: 0, ytdActual: 0, ytdBudget: 0, varianceDollar: 0 }
  );
}

// ── Sub-components ───────────────────────────────────────────────────────────

function SectionHeader({ label }: { label: string }) {
  return (
    <TableRow className="hover:bg-transparent">
      <TableCell
        colSpan={7}
        className="py-2 px-4 text-[10px] font-semibold uppercase tracking-widest text-[var(--muted-foreground)] bg-[var(--muted)]/40"
      >
        {label}
      </TableCell>
    </TableRow>
  );
}

function SubtotalRow({
  label,
  totals,
  isIncome,
}: {
  label: string;
  totals: SectionSummary;
  isIncome: boolean;
}) {
  return (
    <TableRow className="font-semibold bg-[var(--muted)]/20 hover:bg-[var(--muted)]/30">
      <TableCell className="text-sm pl-4">{label}</TableCell>
      <TableCell className="text-right tabular-nums font-mono text-sm">
        {fmtCurrency(totals.annualBudget)}
      </TableCell>
      <TableCell className="text-right tabular-nums font-mono text-sm">
        {fmtCurrency(totals.mtdActual)}
      </TableCell>
      <TableCell className="text-right tabular-nums font-mono text-sm">
        {fmtCurrency(totals.ytdActual)}
      </TableCell>
      <TableCell className="text-right tabular-nums font-mono text-sm">
        {fmtCurrency(totals.ytdBudget)}
      </TableCell>
      <TableCell className="text-right tabular-nums font-mono text-sm">
        {fmtCurrency(totals.varianceDollar)}
      </TableCell>
      <TableCell className="text-right">
        <VarianceBadge
          actual={totals.ytdActual}
          budget={totals.ytdBudget}
          format="percent"
          higherIsBetter={isIncome}
        />
      </TableCell>
    </TableRow>
  );
}

// ── Main component ───────────────────────────────────────────────────────────

export function BudgetActualsTable({ items, className }: BudgetActualsTableProps) {
  const incomeItems = items.filter((i) => i.section === 'income');
  const expenseItems = items.filter((i) => i.section === 'expense');

  const incomeTotals = sectionTotals(incomeItems);
  const expenseTotals = sectionTotals(expenseItems);

  const noiActual = incomeTotals.ytdActual - expenseTotals.ytdActual;
  const noiBudget = incomeTotals.ytdBudget - expenseTotals.ytdBudget;
  const noiVariance = noiActual - noiBudget;

  return (
    <div className={cn('rounded-lg border border-[var(--border)] overflow-hidden', className)}>
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="w-[200px]">Line Item</TableHead>
            <TableHead className="text-right">Annual Budget</TableHead>
            <TableHead className="text-right">MTD Actual</TableHead>
            <TableHead className="text-right">YTD Actual</TableHead>
            <TableHead className="text-right">YTD Budget</TableHead>
            <TableHead className="text-right">Variance $</TableHead>
            <TableHead className="text-right">Variance %</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {/* ── Income section ── */}
          <SectionHeader label="Income" />
          {incomeItems.map((item) => (
            <TableRow key={item.id}>
              <TableCell className="text-sm pl-6 text-[var(--muted-foreground)]">
                {item.category}
              </TableCell>
              <TableCell className="text-right tabular-nums font-mono text-sm">
                {fmtCurrency(item.annualBudget)}
              </TableCell>
              <TableCell className="text-right tabular-nums font-mono text-sm">
                {fmtCurrency(item.mtdActual)}
              </TableCell>
              <TableCell className="text-right tabular-nums font-mono text-sm">
                {fmtCurrency(item.ytdActual)}
              </TableCell>
              <TableCell className="text-right tabular-nums font-mono text-sm">
                {fmtCurrency(item.ytdBudget)}
              </TableCell>
              <TableCell
                className={cn(
                  'text-right tabular-nums font-mono text-sm',
                  item.varianceDollar >= 0 ? 'text-[#22c97a]' : 'text-[#e8504a]'
                )}
              >
                {item.varianceDollar >= 0 ? '+' : ''}
                {fmtCurrency(item.varianceDollar)}
              </TableCell>
              <TableCell className="text-right">
                <VarianceBadge
                  actual={item.ytdActual}
                  budget={item.ytdBudget}
                  format="percent"
                  higherIsBetter={true}
                />
              </TableCell>
            </TableRow>
          ))}
          <SubtotalRow label="Total Income" totals={incomeTotals} isIncome={true} />

          {/* ── Expense section ── */}
          <SectionHeader label="Expenses" />
          {expenseItems.map((item) => (
            <TableRow key={item.id}>
              <TableCell className="text-sm pl-6 text-[var(--muted-foreground)]">
                {item.category}
              </TableCell>
              <TableCell className="text-right tabular-nums font-mono text-sm">
                {fmtCurrency(item.annualBudget)}
              </TableCell>
              <TableCell className="text-right tabular-nums font-mono text-sm">
                {fmtCurrency(item.mtdActual)}
              </TableCell>
              <TableCell className="text-right tabular-nums font-mono text-sm">
                {fmtCurrency(item.ytdActual)}
              </TableCell>
              <TableCell className="text-right tabular-nums font-mono text-sm">
                {fmtCurrency(item.ytdBudget)}
              </TableCell>
              <TableCell
                className={cn(
                  'text-right tabular-nums font-mono text-sm',
                  item.varianceDollar <= 0 ? 'text-[#22c97a]' : 'text-[#e8504a]'
                )}
              >
                {item.varianceDollar >= 0 ? '+' : ''}
                {fmtCurrency(item.varianceDollar)}
              </TableCell>
              <TableCell className="text-right">
                <VarianceBadge
                  actual={item.ytdActual}
                  budget={item.ytdBudget}
                  format="percent"
                  higherIsBetter={false}
                />
              </TableCell>
            </TableRow>
          ))}
          <SubtotalRow label="Total Expenses" totals={expenseTotals} isIncome={false} />

          {/* ── NOI row ── */}
          <TableRow className="bg-[var(--primary)]/5 hover:bg-[var(--primary)]/10 border-t-2 border-[var(--border)]">
            <TableCell className="text-sm font-bold pl-4 text-[var(--foreground)]">
              Net Operating Income
            </TableCell>
            <TableCell className="text-right tabular-nums font-mono text-sm font-bold">
              {fmtCurrency(incomeTotals.annualBudget - expenseTotals.annualBudget)}
            </TableCell>
            <TableCell className="text-right tabular-nums font-mono text-sm font-bold">
              {fmtCurrency(incomeTotals.mtdActual - expenseTotals.mtdActual)}
            </TableCell>
            <TableCell className="text-right tabular-nums font-mono text-sm font-bold">
              {fmtCurrency(noiActual)}
            </TableCell>
            <TableCell className="text-right tabular-nums font-mono text-sm font-bold">
              {fmtCurrency(noiBudget)}
            </TableCell>
            <TableCell
              className={cn(
                'text-right tabular-nums font-mono text-sm font-bold',
                noiVariance >= 0 ? 'text-[#22c97a]' : 'text-[#e8504a]'
              )}
            >
              {noiVariance >= 0 ? '+' : ''}
              {fmtCurrency(noiVariance)}
            </TableCell>
            <TableCell className="text-right">
              <VarianceBadge
                actual={noiActual}
                budget={noiBudget}
                format="percent"
                higherIsBetter={true}
              />
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  );
}
