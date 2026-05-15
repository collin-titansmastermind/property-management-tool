'use client';

import * as React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PropertySelector } from '@/components/shared/property-selector';
import { InsightCard } from './insight-card';
import { ChartTooltip, type ChartTooltipProps } from '@/components/charts/chart-tooltip';
import {
  generateProperties,
  generatePropertyFinancialSummaries,
  generateOccupancySnapshots,
} from '@/lib/seed-data';

// ── Formatting ─────────────────────────────────────────────────────────────────

function fmtCurrency(n: number): string {
  if (Math.abs(n) >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (Math.abs(n) >= 1_000) return `$${(n / 1_000).toFixed(0)}K`;
  return `$${n.toLocaleString()}`;
}

function currencyTick(value: number): string {
  if (Math.abs(value) >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
  if (Math.abs(value) >= 1_000) return `$${(value / 1_000).toFixed(0)}K`;
  return `$${value}`;
}

function fmtPct(n: number): string {
  return `${n.toFixed(1)}%`;
}

const GRID_COLOR = 'var(--border)';
const LABEL_COLOR = 'var(--muted-foreground)';
const MONO_FONT = 'var(--font-mono, monospace)';

// Chart colors for up to 5 properties
const COLORS = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-5)',
  'var(--chart-6)',
];

// ── Component ──────────────────────────────────────────────────────────────────

export function ComparisonsTab() {
  const allProperties = React.useMemo(() => generateProperties(), []);
  const [selectedIds, setSelectedIds] = React.useState<number[]>([1, 2, 3]);

  const summaries = React.useMemo(() => generatePropertyFinancialSummaries(), []);

  const propertyOptions = React.useMemo(
    () => allProperties.map((p) => ({ id: p.id, name: p.name })),
    [allProperties]
  );

  // Cap selection at 5
  function handleSelectionChange(ids: number[]) {
    setSelectedIds(ids.slice(0, 5));
  }

  // Build comparison data for selected properties
  const comparisonData = React.useMemo(() => {
    return selectedIds.map((propId) => {
      const prop = allProperties.find((p) => p.id === propId);
      const summary = summaries.find((s) => s.propertyId === propId);
      const occSnap = generateOccupancySnapshots(propId, 1)[0];

      if (!prop || !summary) return null;

      return {
        id: propId,
        name: prop.name,
        shortName: prop.name.split(' ').slice(0, 2).join(' '),
        city: prop.city,
        state: prop.state,
        noi: summary.noi,
        revenue: summary.grossRevenue,
        expenses: summary.totalExpenses,
        occupancyRate: occSnap.occupancyRate,
        noiMargin: summary.noiMargin,
        expenseRatio:
          summary.grossRevenue > 0
            ? Math.round((summary.totalExpenses / summary.grossRevenue) * 1000) / 10
            : 0,
      };
    }).filter((x): x is NonNullable<typeof x> => x !== null);
  }, [selectedIds, allProperties, summaries]);

  // NOI chart data
  const noiChartData = React.useMemo(
    () =>
      comparisonData.map((d, i) => ({
        name: d.shortName,
        NOI: d.noi,
        color: COLORS[i % COLORS.length],
      })),
    [comparisonData]
  );

  const bestByNoi = [...comparisonData].sort((a, b) => b.noi - a.noi)[0];
  const worstByNoi = [...comparisonData].sort((a, b) => a.noi - b.noi)[0];

  const hasSelection = selectedIds.length >= 2;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      {/* ── Property Selector ─────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-sm font-semibold text-[var(--foreground)]">
            Select Properties to Compare
          </h3>
          <p className="text-xs text-[var(--muted-foreground)] mt-0.5">
            Choose 2–5 properties for side-by-side analysis
          </p>
        </div>
        <PropertySelector
          properties={propertyOptions}
          selected={selectedIds}
          onChange={handleSelectionChange}
          placeholder="Select properties..."
        />
      </div>

      {/* ── Empty state ───────────────────────────────────────────────────────── */}
      {!hasSelection && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-16">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--secondary)]">
              <svg
                className="h-6 w-6 text-[var(--muted-foreground)]"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                />
              </svg>
            </div>
            <p className="text-sm font-medium text-[var(--foreground)]">
              Select 2–5 properties to compare
            </p>
            <p className="text-xs text-[var(--muted-foreground)] max-w-sm text-center">
              Use the property selector above to choose which properties you want to
              compare side by side.
            </p>
          </CardContent>
        </Card>
      )}

      {/* ── Comparison Table ──────────────────────────────────────────────────── */}
      {hasSelection && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold text-[var(--foreground)]">
              Side-by-Side Metrics
            </CardTitle>
            <p className="text-xs text-[var(--muted-foreground)]">
              Current month performance
            </p>
          </CardHeader>
          <CardContent className="pt-0 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--border)]">
                  <th className="pb-3 text-left text-xs font-medium text-[var(--muted-foreground)] uppercase tracking-wider min-w-[120px]">
                    Metric
                  </th>
                  {comparisonData.map((prop, i) => (
                    <th
                      key={prop.id}
                      className="pb-3 text-right text-xs font-medium text-[var(--muted-foreground)] uppercase tracking-wider min-w-[100px]"
                    >
                      <span
                        className="inline-flex items-center gap-1.5"
                        style={{ color: COLORS[i % COLORS.length] }}
                      >
                        <span
                          className="inline-block h-2 w-2 rounded-full"
                          style={{ backgroundColor: COLORS[i % COLORS.length] }}
                        />
                        {prop.shortName}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {/* Revenue */}
                <tr>
                  <td className="py-2.5 pr-4 text-[var(--muted-foreground)]">Revenue</td>
                  {comparisonData.map((d) => (
                    <td key={d.id} className="py-2.5 text-right font-mono tabular-nums text-[var(--foreground)]">
                      {fmtCurrency(d.revenue)}
                    </td>
                  ))}
                </tr>
                {/* Expenses */}
                <tr>
                  <td className="py-2.5 pr-4 text-[var(--muted-foreground)]">Expenses</td>
                  {comparisonData.map((d) => (
                    <td key={d.id} className="py-2.5 text-right font-mono tabular-nums text-[#f5a623]">
                      {fmtCurrency(d.expenses)}
                    </td>
                  ))}
                </tr>
                {/* NOI */}
                <tr className="bg-[var(--muted)]/40">
                  <td className="py-2.5 pr-4 font-medium text-[var(--foreground)]">NOI</td>
                  {comparisonData.map((d) => (
                    <td
                      key={d.id}
                      className={`py-2.5 text-right font-mono tabular-nums font-semibold ${
                        d.noi >= 0 ? 'text-[#22c97a]' : 'text-[#e8504a]'
                      }`}
                    >
                      {fmtCurrency(d.noi)}
                    </td>
                  ))}
                </tr>
                {/* Occupancy */}
                <tr>
                  <td className="py-2.5 pr-4 text-[var(--muted-foreground)]">Occupancy</td>
                  {comparisonData.map((d) => (
                    <td key={d.id} className="py-2.5 text-right font-mono tabular-nums text-[var(--foreground)]">
                      {fmtPct(d.occupancyRate)}
                    </td>
                  ))}
                </tr>
                {/* NOI Margin */}
                <tr>
                  <td className="py-2.5 pr-4 text-[var(--muted-foreground)]">NOI Margin</td>
                  {comparisonData.map((d) => (
                    <td key={d.id} className="py-2.5 text-right font-mono tabular-nums text-[var(--foreground)]">
                      {fmtPct(d.noiMargin)}
                    </td>
                  ))}
                </tr>
                {/* Expense Ratio */}
                <tr>
                  <td className="py-2.5 pr-4 text-[var(--muted-foreground)]">Expense Ratio</td>
                  {comparisonData.map((d) => (
                    <td
                      key={d.id}
                      className={`py-2.5 text-right font-mono tabular-nums ${
                        d.expenseRatio > 55 ? 'text-[#e8504a]' : d.expenseRatio > 45 ? 'text-[#f5a623]' : 'text-[#22c97a]'
                      }`}
                    >
                      {fmtPct(d.expenseRatio)}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {/* ── NOI Comparison Chart ──────────────────────────────────────────────── */}
      {hasSelection && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold text-[var(--foreground)]">
              NOI Comparison
            </CardTitle>
            <p className="text-xs text-[var(--muted-foreground)]">
              Net Operating Income across selected properties (current month)
            </p>
          </CardHeader>
          <CardContent className="pt-0">
            <ResponsiveContainer width="100%" height={240}>
              <BarChart
                data={noiChartData}
                margin={{ top: 8, right: 16, bottom: 0, left: 8 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={GRID_COLOR}
                  vertical={false}
                />
                <XAxis
                  dataKey="name"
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
                <Bar
                  dataKey="NOI"
                  name="NOI"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={56}
                  fill="var(--chart-1)"
                />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* ── Insight Card ───────────────────────────────────────────────────────── */}
      {hasSelection && bestByNoi && worstByNoi && bestByNoi.id !== worstByNoi.id && (
        <InsightCard
          direction="neutral"
          whatChanged={`${bestByNoi.name} leads with ${fmtCurrency(bestByNoi.noi)} NOI. ${worstByNoi.name} lags at ${fmtCurrency(worstByNoi.noi)}.`}
          whyItMatters={`A ${fmtCurrency(bestByNoi.noi - worstByNoi.noi)} NOI gap between properties suggests significant operational differences. Understanding the drivers can unlock portfolio-wide improvements.`}
          suggestedAction={{
            label: `Benchmark expense categories at ${worstByNoi.name}`,
          }}
        />
      )}
    </motion.div>
  );
}
