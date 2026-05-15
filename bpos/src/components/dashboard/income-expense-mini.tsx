'use client';

import * as React from 'react';
import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { MetricCard } from './metric-card';
import { cn } from '@/lib/utils';

// ── Formatters ──────────────────────────────────────────────────────────────────

function fmtK(n: number): string {
  if (Math.abs(n) >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (Math.abs(n) >= 1_000) return `$${(n / 1_000).toFixed(0)}K`;
  return `$${n}`;
}

// ── Custom tooltip ──────────────────────────────────────────────────────────────

function MiniTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ name: string; value: number; color: string }>;
  label?: string;
}) {
  if (!active || !payload || !payload.length) return null;

  return (
    <div className="rounded-lg border border-border bg-popover px-3 py-2 shadow-lg">
      <p className="mb-1.5 text-xs font-semibold text-muted-foreground">{label}</p>
      {payload.map((entry) => (
        <div key={entry.name} className="flex items-center gap-2 text-xs">
          <span
            className="h-2 w-2 rounded-full shrink-0"
            style={{ background: entry.color }}
          />
          <span className="text-muted-foreground">{entry.name}:</span>
          <span className="font-mono font-semibold text-foreground">
            {fmtK(entry.value)}
          </span>
        </div>
      ))}
    </div>
  );
}

// ── Chart data type ─────────────────────────────────────────────────────────────

export interface IncomeExpensePoint {
  label: string;
  income: number;
  expense: number;
  noi: number;
}

// ── Props & Component ───────────────────────────────────────────────────────────

export interface IncomeExpenseMiniProps {
  data: IncomeExpensePoint[]; // last 6 months
  isLoading?: boolean;
  className?: string;
}

export function IncomeExpenseMini({ data, isLoading, className }: IncomeExpenseMiniProps) {
  // Summary: latest month
  const latest = data[data.length - 1];
  const latestNoi = latest?.noi ?? 0;
  const prevNoi = data[data.length - 2]?.noi ?? latestNoi;
  const deltaPct = prevNoi !== 0 ? ((latestNoi - prevNoi) / Math.abs(prevNoi)) * 100 : 0;

  return (
    <MetricCard
      title="Income vs Expense"
      value={fmtK(latestNoi)}
      subtitle="Net NOI · last 6 months"
      delta={{ value: deltaPct, label: 'MoM' }}
      isLoading={isLoading}
      className={cn('h-full', className)}
      visual={
        <div className="h-[120px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={data}
              margin={{ top: 4, right: 2, bottom: 0, left: -20 }}
              barGap={2}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="var(--border)"
                vertical={false}
              />
              <XAxis
                dataKey="label"
                tick={{ fill: 'var(--muted-foreground)', fontSize: 10, fontFamily: 'var(--font-mono)' }}
                axisLine={false}
                tickLine={false}
                dy={4}
                interval={1}
              />
              <YAxis
                tickFormatter={(v: number) => fmtK(v)}
                tick={{ fill: 'var(--muted-foreground)', fontSize: 10, fontFamily: 'var(--font-mono)' }}
                axisLine={false}
                tickLine={false}
                width={40}
              />
              <Tooltip
                content={<MiniTooltip />}
                cursor={{ fill: 'var(--muted)', opacity: 0.4 }}
              />
              <Bar
                dataKey="income"
                name="Income"
                fill="var(--chart-1)"
                radius={[3, 3, 0, 0]}
                maxBarSize={28}
                opacity={0.85}
              />
              <Bar
                dataKey="expense"
                name="Expense"
                fill="var(--chart-3)"
                radius={[3, 3, 0, 0]}
                maxBarSize={28}
                opacity={0.75}
              />
              <Line
                type="monotone"
                dataKey="noi"
                name="NOI"
                stroke="var(--chart-2)"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4, strokeWidth: 0, fill: 'var(--chart-2)' }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      }
    />
  );
}
