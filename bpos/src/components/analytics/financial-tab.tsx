'use client';

import * as React from 'react';
import { DollarSign, TrendingUp, ArrowDown } from 'lucide-react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { KpiCard } from '@/components/shared/kpi-card';
import { InsightCard } from './insight-card';
import { ChartTooltip, type ChartTooltipProps } from '@/components/charts/chart-tooltip';
import {
  generateProperties,
  aggregateFinancials,
  aggregateNoi,
  generatePropertyFinancialSummaries,
} from '@/lib/seed-data';
import { fmtCurrency } from '@/lib/format';

// ── Chart tick formatter ────────────────────────────────────────────────────────

function currencyTick(value: number): string {
  if (Math.abs(value) >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
  if (Math.abs(value) >= 1_000) return `$${(value / 1_000).toFixed(0)}K`;
  return `$${value}`;
}

const GRID_COLOR = 'var(--border)';
const LABEL_COLOR = 'var(--muted-foreground)';
const MONO_FONT = 'var(--font-mono, monospace)';

// ── Component ──────────────────────────────────────────────────────────────────

export function FinancialTab() {
  const properties = React.useMemo(() => generateProperties(), []);

  const financialData = React.useMemo(
    () =>
      aggregateFinancials(properties, 12).map((d) => ({
        label: d.label,
        income: d.income,
        expense: d.expense,
        noi: d.noi,
      })),
    [properties]
  );

  const noiData = React.useMemo(
    () =>
      aggregateNoi(properties, 12).map((d) => ({
        label: d.label,
        noi: d.noi,
        budget: d.budget,
      })),
    [properties]
  );

  const summaries = React.useMemo(() => generatePropertyFinancialSummaries(), []);

  // Portfolio KPIs from latest month
  const totals = React.useMemo(
    () =>
      summaries.reduce(
        (acc, s) => ({
          grossRevenue: acc.grossRevenue + s.grossRevenue,
          totalExpenses: acc.totalExpenses + s.totalExpenses,
          noi: acc.noi + s.noi,
        }),
        { grossRevenue: 0, totalExpenses: 0, noi: 0 }
      ),
    [summaries]
  );

  // Compute MoM deltas from last two months of aggregated data
  const momDelta = React.useMemo(() => {
    if (financialData.length < 2) return { revenue: 0, expenses: 0, noi: 0 };
    const prev = financialData[financialData.length - 2];
    const curr = financialData[financialData.length - 1];
    const pct = (curr: number, prev: number) =>
      prev !== 0 ? Math.round(((curr - prev) / Math.abs(prev)) * 1000) / 10 : 0;
    return {
      revenue: pct(curr.income, prev.income),
      expenses: pct(curr.expense, prev.expense),
      noi: pct(curr.noi, prev.noi),
    };
  }, [financialData]);

  // NOI insight
  const noiInsight = React.useMemo(() => {
    const last = noiData[noiData.length - 1];
    if (!last) return null;
    const variance = last.noi - last.budget;
    const pct = last.budget !== 0 ? Math.round((variance / Math.abs(last.budget)) * 100) : 0;
    const isPositive = variance >= 0;
    const worstProp = [...summaries].sort((a, b) => a.noi - b.noi)[0];
    return { isPositive, pct, variance, worstProp };
  }, [noiData, summaries]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      {/* ── KPI Row ───────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiCard
          title="Total Revenue"
          value={fmtCurrency(totals.grossRevenue)}
          subtitle="Current month, all properties"
          icon={DollarSign}
          variant="default"
          trend={{
            value: Math.abs(momDelta.revenue),
            isPositive: momDelta.revenue >= 0,
          }}
        />
        <KpiCard
          title="Total Expenses"
          value={fmtCurrency(totals.totalExpenses)}
          subtitle="Current month, all properties"
          icon={ArrowDown}
          variant="warning"
          trend={{
            value: Math.abs(momDelta.expenses),
            isPositive: momDelta.expenses <= 0,
          }}
        />
        <KpiCard
          title="Net Operating Income"
          value={fmtCurrency(totals.noi)}
          subtitle="Revenue minus operating expenses"
          icon={TrendingUp}
          variant={totals.noi >= 0 ? 'success' : 'danger'}
          trend={{
            value: Math.abs(momDelta.noi),
            isPositive: momDelta.noi >= 0,
          }}
        />
      </div>

      {/* ── NOI Trend Chart ────────────────────────────────────────────────────── */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold text-[var(--foreground)]">
            NOI Trend — Actual vs Budget (12 Months)
          </CardTitle>
          <p className="text-xs text-[var(--muted-foreground)]">
            Portfolio aggregate • solid = actual, dashed = budget
          </p>
        </CardHeader>
        <CardContent className="pt-0">
          <ResponsiveContainer width="100%" height={280}>
            <LineChart
              data={noiData}
              margin={{ top: 8, right: 16, bottom: 0, left: 8 }}
            >
              <defs>
                <linearGradient id="noiActualGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke={GRID_COLOR}
                vertical={false}
              />
              <XAxis
                dataKey="label"
                tick={{ fill: LABEL_COLOR, fontSize: 11, fontFamily: MONO_FONT }}
                axisLine={false}
                tickLine={false}
                dy={8}
              />
              <YAxis
                tickFormatter={currencyTick}
                tick={{ fill: LABEL_COLOR, fontSize: 11, fontFamily: MONO_FONT }}
                axisLine={false}
                tickLine={false}
                width={60}
              />
              <Tooltip
                content={({ active, payload, label }) => (
                  <ChartTooltip
                    active={active}
                    payload={payload as unknown as ChartTooltipProps['payload']}
                    label={label as string}
                    formatter={fmtCurrency}
                  />
                )}
              />
              <Legend
                wrapperStyle={{
                  color: LABEL_COLOR,
                  fontSize: 12,
                  paddingTop: 12,
                }}
              />
              <Line
                type="monotone"
                dataKey="noi"
                name="Actual NOI"
                stroke="var(--chart-1)"
                strokeWidth={2}
                dot={{ r: 3, fill: 'var(--chart-1)', strokeWidth: 0 }}
                activeDot={{ r: 5, fill: 'var(--chart-1)', strokeWidth: 0 }}
              />
              <Line
                type="monotone"
                dataKey="budget"
                name="Budget"
                stroke="var(--chart-6)"
                strokeWidth={1.5}
                strokeDasharray="5 4"
                dot={false}
                activeDot={{ r: 4, fill: 'var(--chart-6)', strokeWidth: 0 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* ── Income vs Expense Breakdown ────────────────────────────────────────── */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold text-[var(--foreground)]">
            Income vs Expense Breakdown — 12 Months
          </CardTitle>
          <p className="text-xs text-[var(--muted-foreground)]">
            Stacked by income and operating expense
          </p>
        </CardHeader>
        <CardContent className="pt-0">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart
              data={financialData}
              margin={{ top: 8, right: 16, bottom: 0, left: 8 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke={GRID_COLOR}
                vertical={false}
              />
              <XAxis
                dataKey="label"
                tick={{ fill: LABEL_COLOR, fontSize: 11, fontFamily: MONO_FONT }}
                axisLine={false}
                tickLine={false}
                dy={8}
              />
              <YAxis
                tickFormatter={currencyTick}
                tick={{ fill: LABEL_COLOR, fontSize: 11, fontFamily: MONO_FONT }}
                axisLine={false}
                tickLine={false}
                width={60}
              />
              <Tooltip
                content={({ active, payload, label }) => (
                  <ChartTooltip
                    active={active}
                    payload={payload as unknown as ChartTooltipProps['payload']}
                    label={label as string}
                    formatter={fmtCurrency}
                  />
                )}
              />
              <Legend
                wrapperStyle={{
                  color: LABEL_COLOR,
                  fontSize: 12,
                  paddingTop: 12,
                }}
              />
              <Bar
                dataKey="income"
                name="Income"
                fill="var(--chart-2)"
                radius={[3, 3, 0, 0]}
                maxBarSize={36}
              />
              <Bar
                dataKey="expense"
                name="Expense"
                fill="var(--chart-3)"
                radius={[3, 3, 0, 0]}
                maxBarSize={36}
              />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* ── Insight Card ───────────────────────────────────────────────────────── */}
      {noiInsight && (
        <InsightCard
          direction={noiInsight.isPositive ? 'positive' : 'negative'}
          whatChanged={
            noiInsight.isPositive
              ? `NOI exceeded budget by ${fmtCurrency(noiInsight.variance)} (${noiInsight.pct}%) this month.`
              : `NOI missed budget by ${fmtCurrency(Math.abs(noiInsight.variance))} (${Math.abs(noiInsight.pct)}%) this month.`
          }
          whyItMatters={
            noiInsight.isPositive
              ? 'Positive variance indicates disciplined expense management and strong rental income. This is above the 3% budgeted growth target.'
              : 'A miss relative to budget may signal rising operating costs or revenue shortfalls. Sustained misses compress portfolio returns.'
          }
          suggestedAction={
            noiInsight.worstProp
              ? {
                  label: `Review expense increases at ${noiInsight.worstProp.propertyName}`,
                }
              : undefined
          }
        />
      )}
    </motion.div>
  );
}
