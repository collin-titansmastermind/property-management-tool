'use client';

import * as React from 'react';
import { GitCompare } from 'lucide-react';
import { PropertySelector } from '@/components/shared/property-selector';
import { VarianceBars } from '@/components/charts/variance-bars';
import { NoiTrendChart } from '@/components/charts/noi-trend-chart';
import { OccupancyDonut } from '@/components/charts/occupancy-donut';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/shared/empty-state';
import {
  generateProperties,
  generateFinancialSnapshots,
  generateOccupancySnapshots,
  generateNoiHistory,
  type Property,
} from '@/lib/seed-data';

function fmtCurrency(n: number): string {
  if (Math.abs(n) >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (Math.abs(n) >= 1_000) return `$${(n / 1_000).toFixed(0)}K`;
  return `$${n.toLocaleString()}`;
}

function fmtPct(n: number): string {
  return `${n.toFixed(1)}%`;
}

interface PropertyMetrics {
  property: Property;
  grossRevenue: number;
  totalExpenses: number;
  noi: number;
  noiMargin: number;
  cashFlow: number;
  occupancyRate: number;
  occupiedUnits: number;
  vacantUnits: number;
  avgRent: number;
  noiTrend: { month: string; noi: number; budget?: number }[];
}

function MetricRow({
  label,
  values,
  format,
  higherIsBetter = true,
}: {
  label: string;
  values: number[];
  format: 'currency' | 'percent' | 'number';
  higherIsBetter?: boolean;
}) {
  const max = Math.max(...values);
  const min = Math.min(...values);

  function fmt(n: number) {
    if (format === 'currency') return fmtCurrency(n);
    if (format === 'percent') return fmtPct(n);
    return n.toLocaleString();
  }

  return (
    <tr className="border-b border-[var(--border)] last:border-0">
      <td className="py-3 pr-4 text-sm text-[#8c939e] font-medium whitespace-nowrap">
        {label}
      </td>
      {values.map((val, i) => {
        const isBest = higherIsBetter ? val === max : val === min;
        const isWorst = higherIsBetter ? val === min && values.length > 1 && min !== max : val === max && values.length > 1 && min !== max;
        return (
          <td
            key={i}
            className={[
              'py-3 px-4 text-right tabular-nums font-mono text-sm',
              isBest ? 'text-[#22c97a] font-semibold' : isWorst ? 'text-[#e8504a]' : 'text-[#e8eaed]',
            ].join(' ')}
          >
            {fmt(val)}
          </td>
        );
      })}
    </tr>
  );
}

export default function ComparePage() {
  const allProperties = React.useMemo(() => generateProperties(), []);
  const [selectedIds, setSelectedIds] = React.useState<number[]>(
    allProperties.slice(0, 3).map((p) => p.id)
  );

  const activeProperties = React.useMemo(
    () =>
      selectedIds.length > 0
        ? allProperties.filter((p) => selectedIds.includes(p.id))
        : [],
    [allProperties, selectedIds]
  );

  const metrics: PropertyMetrics[] = React.useMemo(() => {
    return activeProperties.map((prop) => {
      const snaps = generateFinancialSnapshots(prop.id, 12);
      const latest = snaps[snaps.length - 1];
      const occ = generateOccupancySnapshots(prop.id, 1)[0];
      const noiTrend = generateNoiHistory(prop.id, 12).map((h) => ({
        month: h.month.slice(5, 7),
        noi: h.noi,
        budget: h.budget,
      }));

      return {
        property: prop,
        grossRevenue: latest.grossRevenue,
        totalExpenses: latest.totalExpenses,
        noi: latest.noi,
        noiMargin: latest.totalIncome > 0 ? (latest.noi / latest.totalIncome) * 100 : 0,
        cashFlow: latest.cashFlow,
        occupancyRate: occ.occupancyRate,
        occupiedUnits: occ.occupiedUnits,
        vacantUnits: occ.totalUnits - occ.occupiedUnits,
        avgRent: occ.avgRent,
        noiTrend,
      };
    });
  }, [activeProperties]);

  const varianceBarsData = React.useMemo(() => {
    if (metrics.length < 2) return [];
    const baseline = metrics.reduce((sum, m) => sum + m.noi, 0) / metrics.length;
    return metrics.map((m) => ({
      label: m.property.name.replace(/ (Apartments|Village|Residences|Commons|Flats|Heights|Landing|Court|Plaza)$/, ''),
      variance: m.noi - baseline,
      variancePct: baseline > 0 ? ((m.noi - baseline) / baseline) * 100 : 0,
    }));
  }, [metrics]);

  const COLORS = ['#3d7fff', '#22c97a', '#f5a623', '#9b7aff'];

  return (
    <div className="space-y-6">
      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#e8eaed]">
            Property Comparison
          </h1>
          <p className="mt-0.5 text-sm text-[#8c939e]">
            Side-by-side performance analysis — select 2 to 4 properties
          </p>
        </div>
        <PropertySelector
          properties={allProperties.map((p) => ({ id: p.id, name: p.name }))}
          selected={selectedIds}
          onChange={(ids) => setSelectedIds(ids.slice(0, 4))}
          placeholder="Select properties to compare"
          className="w-[260px]"
        />
      </div>

      {activeProperties.length < 2 ? (
        <Card>
          <CardContent className="py-12">
            <EmptyState
              icon={GitCompare}
              title="Select at least 2 properties"
              description="Use the property selector above to choose 2–4 properties to compare side by side."
            />
          </CardContent>
        </Card>
      ) : (
        <>
          {/* ── KPI Comparison Grid ────────────────────────────────────────── */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle>KPI Comparison</CardTitle>
              <p className="text-xs text-[#8c939e]">
                Best value highlighted in green, worst in red
              </p>
            </CardHeader>
            <CardContent className="pt-0 overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-[var(--border)]">
                    <th className="py-3 pr-4 text-left text-xs font-semibold uppercase tracking-wider text-[#8c939e]">
                      Metric
                    </th>
                    {metrics.map((m, i) => (
                      <th
                        key={m.property.id}
                        className="py-3 px-4 text-right text-xs font-semibold uppercase tracking-wider"
                        style={{ color: COLORS[i % COLORS.length] }}
                      >
                        <span className="block truncate max-w-[120px] ml-auto">
                          {m.property.name}
                        </span>
                        <span className="block text-[#555c66] font-normal normal-case tracking-normal">
                          {m.property.totalUnits} units
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <MetricRow
                    label="Gross Revenue"
                    values={metrics.map((m) => m.grossRevenue)}
                    format="currency"
                  />
                  <MetricRow
                    label="Total Expenses"
                    values={metrics.map((m) => m.totalExpenses)}
                    format="currency"
                    higherIsBetter={false}
                  />
                  <MetricRow
                    label="NOI"
                    values={metrics.map((m) => m.noi)}
                    format="currency"
                  />
                  <MetricRow
                    label="NOI Margin"
                    values={metrics.map((m) => m.noiMargin)}
                    format="percent"
                  />
                  <MetricRow
                    label="Cash Flow"
                    values={metrics.map((m) => m.cashFlow)}
                    format="currency"
                  />
                  <MetricRow
                    label="Occupancy Rate"
                    values={metrics.map((m) => m.occupancyRate)}
                    format="percent"
                  />
                  <MetricRow
                    label="Vacant Units"
                    values={metrics.map((m) => m.vacantUnits)}
                    format="number"
                    higherIsBetter={false}
                  />
                  <MetricRow
                    label="Avg Rent"
                    values={metrics.map((m) => m.avgRent)}
                    format="currency"
                  />
                </tbody>
              </table>
            </CardContent>
          </Card>

          {/* ── Charts Row ────────────────────────────────────────────────── */}
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            {/* NOI Variance bars */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle>NOI vs Portfolio Average</CardTitle>
                <p className="text-xs text-[#8c939e]">
                  Variance from mean — positive is above average
                </p>
              </CardHeader>
              <CardContent className="pt-0">
                <VarianceBars data={varianceBarsData} height={220} />
              </CardContent>
            </Card>

            {/* Occupancy donuts in a grid */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle>Occupancy Breakdown</CardTitle>
                <p className="text-xs text-[#8c939e]">Per-property occupancy</p>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="grid grid-cols-2 gap-4">
                  {metrics.slice(0, 4).map((m) => (
                    <div key={m.property.id} className="text-center">
                      <OccupancyDonut
                        occupied={m.occupiedUnits}
                        vacant={m.vacantUnits}
                        height={130}
                      />
                      <p className="mt-1 text-xs text-[#8c939e] truncate px-2">
                        {m.property.name}
                      </p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* ── NOI Trend per property ─────────────────────────────────────── */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
            {metrics.map((m, i) => (
              <Card key={m.property.id}>
                <CardHeader className="pb-2">
                  <CardTitle className="truncate" style={{ color: COLORS[i % COLORS.length] }}>
                    {m.property.name}
                  </CardTitle>
                  <p className="text-xs text-[#8c939e]">NOI trend — 12 months</p>
                </CardHeader>
                <CardContent className="pt-0">
                  <NoiTrendChart data={m.noiTrend} height={180} />
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
