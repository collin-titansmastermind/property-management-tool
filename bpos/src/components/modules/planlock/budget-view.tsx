'use client';

import * as React from 'react';
import { Lock } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { PlanBudgetLine, PlanLockState } from '@/lib/seed-data';

// ── Types ───────────────────────────────────────────────────────────────────

interface BudgetViewProps {
  budget: PlanBudgetLine[];
  state: PlanLockState;
  className?: string;
}

// ── Helpers ─────────────────────────────────────────────────────────────────

function fmtCurrency(n: number): string {
  const abs = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(2)}M`;
  if (abs >= 1_000) return `${sign}$${(abs / 1_000).toFixed(0)}K`;
  return `${sign}$${abs.toLocaleString()}`;
}

function SectionHeader({ label }: { label: string }) {
  return (
    <TableRow className="hover:bg-transparent">
      <TableCell
        colSpan={2}
        className="py-2 px-4 text-[10px] font-semibold uppercase tracking-widest text-[var(--muted-foreground)] bg-[var(--muted)]/40"
      >
        {label}
      </TableCell>
    </TableRow>
  );
}

// ── Component ────────────────────────────────────────────────────────────────

export function BudgetView({ budget, state, className }: BudgetViewProps) {
  const isLocked = state === 'LOCKED';
  const incomeItems = budget.filter((b) => b.section === 'income');
  const expenseItems = budget.filter((b) => b.section === 'expense');

  const totalIncome = incomeItems.reduce((s, b) => s + b.annualAmount, 0);
  const totalExpenses = expenseItems.reduce((s, b) => s + b.annualAmount, 0);
  const noi = totalIncome - totalExpenses;

  return (
    <div className={cn('space-y-3', className)}>
      {isLocked && (
        <div className="flex items-center gap-2 text-xs text-[#22c97a] bg-[#22c97a]/10 border border-[#22c97a]/20 rounded-lg px-3 py-2">
          <Lock className="h-3.5 w-3.5 shrink-0" />
          <span>This budget is locked. Request an amendment to make changes.</span>
        </div>
      )}

      <div className="rounded-lg border border-[var(--border)] overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-[220px]">Category</TableHead>
              <TableHead className="text-right">Annual Amount</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <SectionHeader label="Income" />
            {incomeItems.map((line) => (
              <TableRow key={line.id}>
                <TableCell className="text-sm pl-6 text-[var(--muted-foreground)]">
                  {line.category}
                </TableCell>
                <TableCell className="text-right tabular-nums font-mono text-sm">
                  {fmtCurrency(line.annualAmount)}
                </TableCell>
              </TableRow>
            ))}
            <TableRow className="font-semibold bg-[var(--muted)]/20 hover:bg-[var(--muted)]/30">
              <TableCell className="text-sm pl-4">Total Income</TableCell>
              <TableCell className="text-right tabular-nums font-mono text-sm">
                {fmtCurrency(totalIncome)}
              </TableCell>
            </TableRow>

            <SectionHeader label="Expenses" />
            {expenseItems.map((line) => (
              <TableRow key={line.id}>
                <TableCell className="text-sm pl-6 text-[var(--muted-foreground)]">
                  {line.category}
                </TableCell>
                <TableCell className="text-right tabular-nums font-mono text-sm">
                  {fmtCurrency(line.annualAmount)}
                </TableCell>
              </TableRow>
            ))}
            <TableRow className="font-semibold bg-[var(--muted)]/20 hover:bg-[var(--muted)]/30">
              <TableCell className="text-sm pl-4">Total Expenses</TableCell>
              <TableCell className="text-right tabular-nums font-mono text-sm">
                {fmtCurrency(totalExpenses)}
              </TableCell>
            </TableRow>

            <TableRow className="bg-[var(--primary)]/5 hover:bg-[var(--primary)]/10 border-t-2 border-[var(--border)]">
              <TableCell className="text-sm font-bold pl-4">Net Operating Income</TableCell>
              <TableCell
                className={cn(
                  'text-right tabular-nums font-mono text-sm font-bold',
                  noi >= 0 ? 'text-[#22c97a]' : 'text-[#e8504a]'
                )}
              >
                {fmtCurrency(noi)}
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
