'use client';

import * as React from 'react';
import {
  Building2,
  DoorOpen,
  TrendingUp,
  Percent,
  DollarSign,
  Briefcase,
} from 'lucide-react';
import { KpiCard } from '@/components/shared/kpi-card';
import { PropertySelector } from '@/components/shared/property-selector';
import { IncomeExpenseChart } from '@/components/charts/income-expense-chart';
import { NoiTrendChart } from '@/components/charts/noi-trend-chart';
import { OccupancyDonut } from '@/components/charts/occupancy-donut';
import { RentDonut } from '@/components/charts/rent-donut';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  generateProperties,
  generateKpiSummary,
  aggregateFinancials,
  aggregateNoi,
  aggregateOccupancy,
  aggregateRentMix,
  generateNoiHistory,
  generateFinancialSnapshots,
} from '@/lib/seed-data';

// ── Formatters ─────────────────────────────────────────────────────────────────

function fmtCurrency(n: number): string {
  if (Math.abs(n) >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (Math.abs(n) >= 1_000) return `$${(n / 1_000).toFixed(0)}K`;
  return `$${n.toLocaleString()}`;
}

function fmtNumber(n: number): string {
  return n.toLocaleString();
}

// ── Page ───────────────────────────────────────────────────────────────────────

export default function DashboardPage() {
  const allProperties = React.useMemo(() => generateProperties(), []);
  const [selectedIds, setSelectedIds] = React.useState<number[]>([]);

  const activeProperties = React.useMemo(
    () =>
      selectedIds.length > 0
        ? allProperties.filter((p) => selectedIds.includes(p.id))
        : allProperties,
    [allProperties, selectedIds]
  );

  const kpi = React.useMemo(() => generateKpiSummary(), []);

  const financialData = React.useMemo(
    () =>
      aggregateFinancials(activeProperties, 12).map((d) => ({
        month: d.label,
        income: d.income,
        expense: d.expense,
        noi: d.noi,
      })),
    [activeProperties]
  );

  const noiData = React.useMemo(
    () =>
      aggregateNoi(activeProperties, 12).map((d) => ({
        month: d.label,
        noi: d.noi,
        budget: d.budget,
      })),
    [activeProperties]
  );

  const occupancy = React.useMemo(
    () => aggregateOccupancy(activeProperties),
    [activeProperties]
  );

  const rentMix = React.useMemo(
    () => aggregateRentMix(activeProperties),
    [activeProperties]
  );

  // Sparkline data per KPI — 12 monthly values
  const noiSparkline = React.useMemo(() => {
    const histories = activeProperties.flatMap((p) =>
      generateNoiHistory(p.id, 12).map((h) => h.noi)
    );
    // Sum per month index
    const months = 12;
    const monthly = Array.from({ length: months }, (_, i) =>
      activeProperties.reduce((sum, p) => {
        const h = generateNoiHistory(p.id, months);
        return sum + (h[i]?.noi ?? 0);
      }, 0)
    );
    return monthly;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeProperties]);

  const revenueSparkline = React.useMemo(() => {
    const months = 12;
    return Array.from({ length: months }, (_, i) =>
      activeProperties.reduce((sum, p) => {
        const snaps = generateFinancialSnapshots(p.id, months);
        return sum + (snaps[i]?.totalIncome ?? 0);
      }, 0)
    );
  }, [activeProperties]);

  const occupancySparkline = React.useMemo(() => {
    const months = 12;
    return Array.from({ length: months }, (_, i) =>
      activeProperties.reduce((sum, p) => {
        const snaps = generateFinancialSnapshots(p.id, months);
        return sum + (snaps[i]?.totalIncome ?? 0);
      }, 0)
    ).map((_, i) => 85 + Math.sin(i * 0.6) * 4 + i * 0.3);
  }, [activeProperties]);

  return (
    <div className="space-y-6">
      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#e8eaed]">
            Portfolio Overview
          </h1>
          <p className="mt-0.5 text-sm text-[#8c939e]">
            Real-time performance across your entire property portfolio
          </p>
        </div>
        <PropertySelector
          properties={allProperties.map((p) => ({ id: p.id, name: p.name }))}
          selected={selectedIds}
          onChange={setSelectedIds}
          placeholder="All properties"
          className="w-[220px]"
        />
      </div>

      {/* ── KPI Row ────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
        <KpiCard
          title="Total Properties"
          value={fmtNumber(activeProperties.length)}
          subtitle={`${kpi.totalUnits} total units`}
          icon={Building2}
          variant="default"
          sparklineData={[3, 4, 4, 5, 5, 6, 6, 6, 6, 6, 6, 6]}
        />
        <KpiCard
          title="Total Units"
          value={fmtNumber(
            activeProperties.reduce((s, p) => s + p.totalUnits, 0)
          )}
          subtitle={`${kpi.vacantUnits} vacant`}
          icon={DoorOpen}
          variant="default"
          trend={{ value: 2.4, isPositive: true }}
        />
        <KpiCard
          title="Portfolio NOI"
          value={fmtCurrency(kpi.portfolioNoi)}
          subtitle="Current month"
          icon={TrendingUp}
          variant="success"
          sparklineData={noiSparkline}
          trend={{ value: 5.2, isPositive: true }}
        />
        <KpiCard
          title="Avg Occupancy"
          value={`${kpi.avgOccupancy}%`}
          subtitle={`${occupancy.occupied} of ${occupancy.total} units`}
          icon={Percent}
          variant="success"
          sparklineData={occupancySparkline}
          trend={{ value: 1.1, isPositive: true }}
        />
        <KpiCard
          title="Revenue MTD"
          value={fmtCurrency(kpi.revenueMtd)}
          subtitle="Gross collected"
          icon={DollarSign}
          variant="default"
          sparklineData={revenueSparkline}
          trend={{ value: 3.7, isPositive: true }}
        />
        <KpiCard
          title="Active Deals"
          value={fmtNumber(kpi.activeDeals)}
          subtitle="In pipeline"
          icon={Briefcase}
          variant="warning"
          sparklineData={[1, 2, 2, 3, 3, 3, 4, 4, 4, 4, 4, 4]}
        />
      </div>

      {/* ── Middle Charts Row ──────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle>Income vs Expenses</CardTitle>
            <p className="text-xs text-[#8c939e]">12-month portfolio view</p>
          </CardHeader>
          <CardContent className="pt-0">
            <IncomeExpenseChart data={financialData} height={280} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle>NOI Trend</CardTitle>
            <p className="text-xs text-[#8c939e]">Actual vs budget</p>
          </CardHeader>
          <CardContent className="pt-0">
            <NoiTrendChart data={noiData} height={280} />
          </CardContent>
        </Card>
      </div>

      {/* ── Bottom Charts Row ──────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle>Portfolio Occupancy</CardTitle>
            <p className="text-xs text-[#8c939e]">
              {occupancy.occupied} occupied / {occupancy.vacant} vacant
            </p>
          </CardHeader>
          <CardContent className="pt-0">
            <OccupancyDonut
              occupied={occupancy.occupied}
              vacant={occupancy.vacant}
              height={240}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle>Rent by Unit Type</CardTitle>
            <p className="text-xs text-[#8c939e]">Average rent per unit mix</p>
          </CardHeader>
          <CardContent className="pt-0">
            <RentDonut data={rentMix} height={240} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
