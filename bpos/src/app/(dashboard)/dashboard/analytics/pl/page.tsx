'use client';

import * as React from 'react';
import { PropertySelector } from '@/components/shared/property-selector';
import { VarianceBadge } from '@/components/shared/variance-badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';
import {
  generateProperties,
  generateBudgetVsActual,
  type BudgetLine,
} from '@/lib/seed-data';

// ── Formatters ─────────────────────────────────────────────────────────────────

function fmtCurrency(n: number): string {
  if (Math.abs(n) >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (Math.abs(n) >= 1_000) return `$${(n / 1_000).toFixed(1)}K`;
  const val = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  return `${sign}$${val.toLocaleString()}`;
}

function fmtPct(actual: number, budget: number): string {
  if (budget === 0) return '—';
  const pct = ((actual - budget) / Math.abs(budget)) * 100;
  const sign = pct >= 0 ? '+' : '';
  return `${sign}${pct.toFixed(1)}%`;
}

// ── Sub-components ─────────────────────────────────────────────────────────────

function SectionHeader({ label }: { label: string }) {
  return (
    <TableRow className="hover:bg-transparent">
      <TableCell
        colSpan={5}
        className="bg-[#1a1e25] py-2 text-xs font-semibold uppercase tracking-widest text-[#8c939e]"
      >
        {label}
      </TableCell>
    </TableRow>
  );
}

function TotalRow({
  label,
  budget,
  actual,
  higherIsBetter = false,
}: {
  label: string;
  budget: number;
  actual: number;
  higherIsBetter?: boolean;
}) {
  const variance = actual - budget;
  return (
    <TableRow className="border-t border-[var(--border)] bg-[#13161b] font-semibold hover:bg-[#1a1e25]">
      <TableCell className="text-[#e8eaed]">{label}</TableCell>
      <TableCell className="text-right tabular-nums font-mono text-[#e8eaed]">
        {fmtCurrency(budget)}
      </TableCell>
      <TableCell className="text-right tabular-nums font-mono text-[#e8eaed]">
        {fmtCurrency(actual)}
      </TableCell>
      <TableCell className="text-right tabular-nums font-mono">
        <span
          className={cn(
            'font-medium',
            higherIsBetter
              ? variance >= 0 ? 'text-[#22c97a]' : 'text-[#e8504a]'
              : variance <= 0 ? 'text-[#22c97a]' : 'text-[#e8504a]'
          )}
        >
          {variance >= 0 ? '+' : ''}{fmtCurrency(variance)}
        </span>
      </TableCell>
      <TableCell className="text-right">
        <VarianceBadge
          actual={actual}
          budget={budget}
          format="percent"
          higherIsBetter={higherIsBetter}
        />
      </TableCell>
    </TableRow>
  );
}

function LineRow({
  line,
  isExpense,
}: {
  line: BudgetLine;
  isExpense: boolean;
}) {
  return (
    <TableRow className="hover:bg-[#1a1e25]/60">
      <TableCell className="pl-6 text-sm text-[#8c939e]">
        {line.category}
      </TableCell>
      <TableCell className="text-right tabular-nums font-mono text-sm text-[#8c939e]">
        {fmtCurrency(line.budgetAmount)}
      </TableCell>
      <TableCell className="text-right tabular-nums font-mono text-sm text-[#e8eaed]">
        {fmtCurrency(line.actualAmount)}
      </TableCell>
      <TableCell className="text-right tabular-nums font-mono text-sm">
        {(() => {
          const variance = line.actualAmount - line.budgetAmount;
          const favorable = isExpense ? variance <= 0 : variance >= 0;
          return (
            <span className={favorable ? 'text-[#22c97a]' : 'text-[#e8504a]'}>
              {variance >= 0 ? '+' : ''}{fmtCurrency(variance)}
            </span>
          );
        })()}
      </TableCell>
      <TableCell className="text-right">
        <VarianceBadge
          actual={line.actualAmount}
          budget={line.budgetAmount}
          format="percent"
          higherIsBetter={!isExpense}
        />
      </TableCell>
    </TableRow>
  );
}

// ── Page ───────────────────────────────────────────────────────────────────────

export default function PLPage() {
  const allProperties = React.useMemo(() => generateProperties(), []);
  const [selectedIds, setSelectedIds] = React.useState<number[]>([allProperties[0].id]);

  const activePropertyId = selectedIds[0] ?? allProperties[0].id;

  const lines = React.useMemo(
    () => generateBudgetVsActual(activePropertyId),
    [activePropertyId]
  );

  const incomeLines = lines.filter((l) => l.section === 'income');
  const expenseLines = lines.filter((l) => l.section === 'expense');
  const belowLines = lines.filter((l) => l.section === 'below_line');

  const totalIncomeBudget = incomeLines.reduce((s, l) => s + l.budgetAmount, 0);
  const totalIncomeActual = incomeLines.reduce((s, l) => s + l.actualAmount, 0);
  const totalExpenseBudget = expenseLines.reduce((s, l) => s + l.budgetAmount, 0);
  const totalExpenseActual = expenseLines.reduce((s, l) => s + l.actualAmount, 0);
  const noibudget = totalIncomeBudget - totalExpenseBudget;
  const noiActual = totalIncomeActual - totalExpenseActual;
  const belowBudget = belowLines.reduce((s, l) => s + l.budgetAmount, 0);
  const belowActual = belowLines.reduce((s, l) => s + l.actualAmount, 0);
  const cashFlowBudget = noibudget - belowBudget;
  const cashFlowActual = noiActual - belowActual;

  const activeProperty = allProperties.find((p) => p.id === activePropertyId);

  return (
    <div className="space-y-6">
      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#e8eaed]">
            P&amp;L Statement
          </h1>
          <p className="mt-0.5 text-sm text-[#8c939e]">
            Budget vs actual for{' '}
            <span className="text-[#e8eaed]">
              {activeProperty?.name ?? 'selected property'}
            </span>{' '}
            &mdash; April 2025
          </p>
        </div>
        <PropertySelector
          properties={allProperties.map((p) => ({ id: p.id, name: p.name }))}
          selected={selectedIds}
          onChange={(ids) => setSelectedIds(ids.length > 0 ? [ids[ids.length - 1]] : [allProperties[0].id])}
          placeholder="Select property"
          className="w-[240px]"
        />
      </div>

      {/* ── Table ──────────────────────────────────────────────────────────── */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle>Budget vs Actual</CardTitle>
          <p className="text-xs text-[#8c939e]">April 2025 — Current Month</p>
        </CardHeader>
        <CardContent className="pt-0 px-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-[260px]">Account</TableHead>
                  <TableHead className="text-right">Budget</TableHead>
                  <TableHead className="text-right">Actual</TableHead>
                  <TableHead className="text-right">Variance ($)</TableHead>
                  <TableHead className="text-right">Variance (%)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {/* Income section */}
                <SectionHeader label="Income" />
                {incomeLines.map((line) => (
                  <LineRow key={line.category} line={line} isExpense={false} />
                ))}
                <TotalRow
                  label="Total Income"
                  budget={totalIncomeBudget}
                  actual={totalIncomeActual}
                  higherIsBetter
                />

                {/* Expense section */}
                <SectionHeader label="Operating Expenses" />
                {expenseLines.map((line) => (
                  <LineRow key={line.category} line={line} isExpense={true} />
                ))}
                <TotalRow
                  label="Total Expenses"
                  budget={totalExpenseBudget}
                  actual={totalExpenseActual}
                  higherIsBetter={false}
                />

                {/* NOI */}
                <TotalRow
                  label="Net Operating Income (NOI)"
                  budget={noibudget}
                  actual={noiActual}
                  higherIsBetter
                />

                {/* Below the line */}
                <SectionHeader label="Below the Line" />
                {belowLines.map((line) => (
                  <LineRow key={line.category} line={line} isExpense={true} />
                ))}
                <TotalRow
                  label="Net Cash Flow"
                  budget={cashFlowBudget}
                  actual={cashFlowActual}
                  higherIsBetter
                />
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
