'use client';

import * as React from 'react';
import {
  LineChart,
  Line,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { MetricCard } from './metric-card';
import { cn } from '@/lib/utils';

// ── Formatters ──────────────────────────────────────────────────────────────────

function fmtNoi(n: number): string {
  if (Math.abs(n) >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (Math.abs(n) >= 1_000) return `$${(n / 1_000).toFixed(1)}K`;
  return `$${n.toLocaleString()}`;
}

function fmtTooltip(n: number): string {
  return `$${n.toLocaleString()}`;
}

// ── Sparkline tooltip ───────────────────────────────────────────────────────────

function SparkTooltip({ active, payload }: { active?: boolean; payload?: Array<{ value: number }> }) {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="rounded-md border border-border bg-popover px-2.5 py-1.5 shadow-md">
      <p className="font-mono text-xs font-semibold text-foreground">
        {fmtTooltip(payload[0].value)}
      </p>
    </div>
  );
}

// ── NOI Sparkline ───────────────────────────────────────────────────────────────

interface NoiSparklineProps {
  data: number[];
  isPositive: boolean;
}

function NoiSparkline({ data, isPositive }: NoiSparklineProps) {
  const chartData = data.map((value, index) => ({ index, value }));
  const color = isPositive ? 'var(--success)' : 'var(--danger)';

  return (
    <div className="h-16 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData} margin={{ top: 4, right: 4, bottom: 4, left: 4 }}>
          <defs>
            <linearGradient id="sparkGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.15} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <Line
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 3, strokeWidth: 0, fill: color }}
          />
          <Tooltip
            content={<SparkTooltip />}
            cursor={{ stroke: color, strokeWidth: 1, strokeDasharray: '3 3' }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

// ── Month labels ────────────────────────────────────────────────────────────────

function MonthLabels({ count }: { count: number }) {
  // Show first and last label
  const now = new Date();
  const months: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push(d.toLocaleDateString('en-US', { month: 'short' }));
  }
  return (
    <div className="flex justify-between px-1">
      <span className="text-[10px] text-muted-foreground">{months[0]}</span>
      <span className="text-[10px] text-muted-foreground">{months[months.length - 1]}</span>
    </div>
  );
}

// ── Props & Component ───────────────────────────────────────────────────────────

export interface CashFlowCardProps {
  noi: number;
  noiHistory: number[]; // 12 monthly values
  isLoading?: boolean;
  className?: string;
}

export function CashFlowCard({ noi, noiHistory, isLoading, className }: CashFlowCardProps) {
  const prev = noiHistory[noiHistory.length - 2] ?? noi;
  const current = noiHistory[noiHistory.length - 1] ?? noi;
  const deltaPct = prev !== 0 ? ((current - prev) / Math.abs(prev)) * 100 : 0;
  const isPositive = deltaPct >= 0;

  return (
    <MetricCard
      title="Portfolio NOI"
      value={fmtNoi(noi)}
      subtitle="Current month"
      delta={{ value: deltaPct, label: 'MoM' }}
      isLoading={isLoading}
      className={cn('h-full', className)}
      visual={
        <div className="space-y-1">
          <NoiSparkline data={noiHistory} isPositive={isPositive} />
          <MonthLabels count={noiHistory.length} />
        </div>
      }
    />
  );
}
