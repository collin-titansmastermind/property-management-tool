'use client';

import * as React from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  ChevronLeft,
  DollarSign,
  TrendingUp,
  BarChart3,
  Home,
  CreditCard,
  AlertTriangle,
} from 'lucide-react';
import { KpiCard } from '@/components/shared/kpi-card';
import { StatusBadge } from '@/components/shared/status-badge';
import { BudgetActualsTable } from '@/components/modules/tracking/budget-actuals-table';
import { AlertPanel } from '@/components/modules/tracking/alert-panel';
import { VarianceBars, type VarianceBarsDataPoint } from '@/components/charts/variance-bars';
import { NoiTrendChart } from '@/components/charts/noi-trend-chart';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  generateProperties,
  generateTrackingData,
  generateAlerts,
  generateNoiHistory,
} from '@/lib/seed-data';

// ── Helpers ─────────────────────────────────────────────────────────────────

function fmtCurrency(n: number): string {
  const abs = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${sign}$${(abs / 1_000).toFixed(0)}K`;
  return `${sign}$${abs.toLocaleString()}`;
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function TrackingDetailPage() {
  const params = useParams();
  const router = useRouter();
  const propertyId = Number(params.propertyId);

  const properties = React.useMemo(() => generateProperties(), []);
  const property = properties.find((p) => p.id === propertyId) ?? properties[0];

  const trackingItems = React.useMemo(
    () => generateTrackingData(property.id),
    [property.id]
  );

  const alerts = React.useMemo(
    () => generateAlerts().filter((a) => a.propertyId === property.id),
    [property.id]
  );

  const noiHistory = React.useMemo(
    () => generateNoiHistory(property.id, 12),
    [property.id]
  );

  // Compute KPIs from tracking data
  const incomeItems = trackingItems.filter((i) => i.section === 'income');
  const expenseItems = trackingItems.filter((i) => i.section === 'expense');
  const ytdIncome = incomeItems.reduce((s, i) => s + i.ytdActual, 0);
  const ytdExpenses = expenseItems.reduce((s, i) => s + i.ytdActual, 0);
  const ytdNoi = ytdIncome - ytdExpenses;
  const budgetNoi =
    incomeItems.reduce((s, i) => s + i.ytdBudget, 0) -
    expenseItems.reduce((s, i) => s + i.ytdBudget, 0);
  const noiVariance = ytdNoi - budgetNoi;

  // Build variance bars data (top 6 by absolute variance)
  const varianceBarsData: VarianceBarsDataPoint[] = trackingItems
    .filter((i) => Math.abs(i.varianceDollar) > 0)
    .sort((a, b) => Math.abs(b.varianceDollar) - Math.abs(a.varianceDollar))
    .slice(0, 6)
    .map((i) => ({
      label: i.category,
      variance: i.varianceDollar,
      variancePct: i.variancePct,
    }));

  // NOI trend data
  const noiTrendData = noiHistory.map((h) => ({
    month: h.month.slice(5), // "MM"
    noi: h.noi,
    budget: h.budget,
  }));

  const statusStr = alerts.length > 0
    ? (alerts.some((a) => a.severity === 'HIGH') ? 'OVERDUE' : 'WATCH')
    : 'ACTIVE';

  return (
    <div className="flex h-[calc(100vh-57px)] overflow-hidden">
      {/* ── Main content ────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-auto min-w-0">
        <div className="max-w-6xl mx-auto px-6 py-6 space-y-6">
          {/* Header */}
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <button
                onClick={() => router.push('/dashboard/tracking')}
                className="flex items-center gap-1 text-xs text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors mb-2"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Portfolio Tracking
              </button>
              <h1 className="font-display text-xl font-semibold text-[var(--foreground)] truncate">
                {property.name}
              </h1>
              <p className="text-sm text-[var(--muted-foreground)] mt-0.5">
                {property.address}, {property.city}, {property.state} &middot; {property.totalUnits} units
              </p>
            </div>
            <StatusBadge status={statusStr} />
          </div>

          {/* KPI cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard
              title="YTD NOI"
              value={fmtCurrency(ytdNoi)}
              icon={DollarSign}
              variant={ytdNoi >= 0 ? 'success' : 'danger'}
              subtitle="Year-to-date"
            />
            <KpiCard
              title="YTD Revenue"
              value={fmtCurrency(ytdIncome)}
              icon={TrendingUp}
              subtitle="Total income"
            />
            <KpiCard
              title="YTD Expenses"
              value={fmtCurrency(ytdExpenses)}
              icon={CreditCard}
              subtitle="Total expenses"
              variant={ytdExpenses > incomeItems.reduce((s, i) => s + i.ytdBudget, 0) ? 'warning' : 'default'}
            />
            <KpiCard
              title="NOI vs Budget"
              value={noiVariance >= 0 ? `+${fmtCurrency(noiVariance)}` : fmtCurrency(noiVariance)}
              icon={BarChart3}
              variant={noiVariance >= 0 ? 'success' : 'danger'}
              subtitle={`${noiVariance >= 0 ? 'Favorable' : 'Unfavorable'} variance`}
            />
          </div>

          {/* Budget vs Actuals table */}
          <div>
            <h2 className="text-sm font-semibold text-[var(--foreground)] mb-3">
              Budget vs Actuals
            </h2>
            <BudgetActualsTable items={trackingItems} />
          </div>

          {/* Charts row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Top Variances</CardTitle>
                <p className="text-xs text-[var(--muted-foreground)]">
                  YTD actual vs budget by line item
                </p>
              </CardHeader>
              <CardContent>
                <VarianceBars data={varianceBarsData} height={260} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">NOI Trend</CardTitle>
                <p className="text-xs text-[var(--muted-foreground)]">
                  12-month actual vs budget
                </p>
              </CardHeader>
              <CardContent>
                <NoiTrendChart data={noiTrendData} height={260} />
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* ── Alert side panel ────────────────────────────────────────────── */}
      <div className="w-[280px] shrink-0 border-l border-[var(--border)] flex flex-col overflow-hidden">
        <AlertPanel
          alerts={generateAlerts()}
          className="flex-1"
        />
      </div>
    </div>
  );
}
