'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { IncomeExpenseChart } from '@/components/charts/income-expense-chart';
import {
  generateBudgetVsActual,
  generateFinancialSnapshots,
  type BudgetLine,
} from '@/lib/seed-data';

// ── Types ─────────────────────────────────────────────────────────────────────

interface FinancialsTabProps {
  propertyId: number;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function fmtCurrency(n: number): string {
  const abs = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${sign}$${(abs / 1_000).toFixed(0)}K`;
  return `${sign}$${abs.toLocaleString()}`;
}

function variancePct(actual: number, budget: number): number {
  if (budget === 0) return 0;
  return ((actual - budget) / Math.abs(budget)) * 100;
}

// ── Budget table row ──────────────────────────────────────────────────────────

interface BudgetRowProps {
  line: BudgetLine;
  higherIsBetter: boolean;
  striped: boolean;
}

function BudgetRow({ line, higherIsBetter, striped }: BudgetRowProps) {
  const variance = line.actualAmount - line.budgetAmount;
  const pct = variancePct(line.actualAmount, line.budgetAmount);
  // "Good" = actual > budget for income, actual < budget for expense
  const isGood = higherIsBetter ? variance >= 0 : variance <= 0;
  const varianceColor = isGood ? 'text-[#22c97a]' : 'text-[#e8504a]';

  return (
    <TableRow className={cn(striped && 'bg-[var(--muted)]/20')}>
      <TableCell className="pl-6 text-sm text-[var(--muted-foreground)]">
        {line.category}
      </TableCell>
      <TableCell className="text-right tabular-nums font-mono text-sm">
        {fmtCurrency(line.budgetAmount)}
      </TableCell>
      <TableCell className="text-right tabular-nums font-mono text-sm">
        {fmtCurrency(line.actualAmount)}
      </TableCell>
      <TableCell className={cn('text-right tabular-nums font-mono text-sm', varianceColor)}>
        {variance >= 0 ? '+' : ''}{fmtCurrency(variance)}
      </TableCell>
      <TableCell className={cn('text-right tabular-nums font-mono text-sm', varianceColor)}>
        {pct >= 0 ? '+' : ''}{pct.toFixed(1)}%
      </TableCell>
    </TableRow>
  );
}

// ── Section header row ────────────────────────────────────────────────────────

function SectionRow({ label }: { label: string }) {
  return (
    <TableRow className="hover:bg-transparent">
      <TableCell
        colSpan={5}
        className="py-2 px-4 text-[10px] font-semibold uppercase tracking-widest text-[var(--muted-foreground)] bg-[var(--muted)]/40"
      >
        {label}
      </TableCell>
    </TableRow>
  );
}

// ── Subtotal row ──────────────────────────────────────────────────────────────

function SubtotalRow({
  label,
  budgetTotal,
  actualTotal,
  higherIsBetter,
}: {
  label: string;
  budgetTotal: number;
  actualTotal: number;
  higherIsBetter: boolean;
}) {
  const variance = actualTotal - budgetTotal;
  const pct = variancePct(actualTotal, budgetTotal);
  const isGood = higherIsBetter ? variance >= 0 : variance <= 0;
  const varianceColor = isGood ? 'text-[#22c97a]' : 'text-[#e8504a]';

  return (
    <TableRow className="font-semibold bg-[var(--muted)]/20 hover:bg-[var(--muted)]/30">
      <TableCell className="pl-4 text-sm">{label}</TableCell>
      <TableCell className="text-right tabular-nums font-mono text-sm">
        {fmtCurrency(budgetTotal)}
      </TableCell>
      <TableCell className="text-right tabular-nums font-mono text-sm">
        {fmtCurrency(actualTotal)}
      </TableCell>
      <TableCell className={cn('text-right tabular-nums font-mono text-sm', varianceColor)}>
        {variance >= 0 ? '+' : ''}{fmtCurrency(variance)}
      </TableCell>
      <TableCell className={cn('text-right tabular-nums font-mono text-sm', varianceColor)}>
        {pct >= 0 ? '+' : ''}{pct.toFixed(1)}%
      </TableCell>
    </TableRow>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export function FinancialsTab({ propertyId }: FinancialsTabProps) {
  const lines = React.useMemo(() => generateBudgetVsActual(propertyId), [propertyId]);
  const snapshots = React.useMemo(
    () => generateFinancialSnapshots(propertyId, 6),
    [propertyId]
  );

  const incomeLines = lines.filter((l) => l.section === 'income');
  const expenseLines = lines.filter((l) => l.section === 'expense');
  const belowLines = lines.filter((l) => l.section === 'below_line');

  const incomeBudgetTotal = incomeLines.reduce((s, l) => s + l.budgetAmount, 0);
  const incomeActualTotal = incomeLines.reduce((s, l) => s + l.actualAmount, 0);
  const expenseBudgetTotal = expenseLines.reduce((s, l) => s + l.budgetAmount, 0);
  const expenseActualTotal = expenseLines.reduce((s, l) => s + l.actualAmount, 0);

  const noiBudget = incomeBudgetTotal - expenseBudgetTotal;
  const noiActual = incomeActualTotal - expenseActualTotal;
  const noiVariance = noiActual - noiBudget;
  const noiPct = variancePct(noiActual, noiBudget);

  // 6-month chart data
  const chartData = snapshots.map((s) => ({
    month: s.month.slice(5), // "MM"
    income: s.totalIncome,
    expense: s.totalExpenses,
    noi: s.noi,
  }));

  return (
    <div className="space-y-6">
      {/* Budget vs Actuals table */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">Budget vs Actuals</CardTitle>
          <p className="text-xs text-[var(--muted-foreground)]">
            Month-to-date comparison by line item
          </p>
        </CardHeader>
        <CardContent className="p-0 pb-1">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="min-w-[180px] pl-6">Line Item</TableHead>
                  <TableHead className="text-right">Budget</TableHead>
                  <TableHead className="text-right">Actual</TableHead>
                  <TableHead className="text-right">Variance $</TableHead>
                  <TableHead className="text-right">Variance %</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {/* Income */}
                <SectionRow label="Income" />
                {incomeLines.map((line, i) => (
                  <BudgetRow key={line.category} line={line} higherIsBetter={true} striped={i % 2 === 1} />
                ))}
                <SubtotalRow
                  label="Total Income"
                  budgetTotal={incomeBudgetTotal}
                  actualTotal={incomeActualTotal}
                  higherIsBetter={true}
                />

                {/* Expenses */}
                <SectionRow label="Operating Expenses" />
                {expenseLines.map((line, i) => (
                  <BudgetRow key={line.category} line={line} higherIsBetter={false} striped={i % 2 === 1} />
                ))}
                <SubtotalRow
                  label="Total Expenses"
                  budgetTotal={expenseBudgetTotal}
                  actualTotal={expenseActualTotal}
                  higherIsBetter={false}
                />

                {/* NOI */}
                <TableRow className="bg-[var(--primary)]/5 hover:bg-[var(--primary)]/10 border-t-2 border-[var(--border)]">
                  <TableCell className="pl-4 text-sm font-bold text-[var(--foreground)]">
                    Net Operating Income
                  </TableCell>
                  <TableCell className="text-right tabular-nums font-mono text-sm font-bold">
                    {fmtCurrency(noiBudget)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums font-mono text-sm font-bold">
                    {fmtCurrency(noiActual)}
                  </TableCell>
                  <TableCell
                    className={cn(
                      'text-right tabular-nums font-mono text-sm font-bold',
                      noiVariance >= 0 ? 'text-[#22c97a]' : 'text-[#e8504a]'
                    )}
                  >
                    {noiVariance >= 0 ? '+' : ''}{fmtCurrency(noiVariance)}
                  </TableCell>
                  <TableCell
                    className={cn(
                      'text-right tabular-nums font-mono text-sm font-bold',
                      noiPct >= 0 ? 'text-[#22c97a]' : 'text-[#e8504a]'
                    )}
                  >
                    {noiPct >= 0 ? '+' : ''}{noiPct.toFixed(1)}%
                  </TableCell>
                </TableRow>

                {/* Below the line */}
                {belowLines.length > 0 && (
                  <>
                    <SectionRow label="Below the Line" />
                    {belowLines.map((line, i) => (
                      <BudgetRow key={line.category} line={line} higherIsBetter={false} striped={i % 2 === 1} />
                    ))}
                  </>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* 6-month income vs expense chart */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">6-Month Income vs Expense Trend</CardTitle>
          <p className="text-xs text-[var(--muted-foreground)]">
            Monthly breakdown with NOI line
          </p>
        </CardHeader>
        <CardContent>
          <IncomeExpenseChart data={chartData} height={260} />
        </CardContent>
      </Card>
    </div>
  );
}
