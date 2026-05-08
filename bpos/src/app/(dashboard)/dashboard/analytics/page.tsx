'use client';

import * as React from 'react';
import {
  DollarSign,
  TrendingUp,
  Percent,
  ArrowDown,
  Banknote,
} from 'lucide-react';
import { KpiCard } from '@/components/shared/kpi-card';
import { DataTable, type ColumnDef } from '@/components/shared/data-table';
import { IncomeExpenseChart } from '@/components/charts/income-expense-chart';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/shared/status-badge';
import {
  generateProperties,
  aggregateFinancials,
  generatePropertyFinancialSummaries,
  type PropertyFinancialSummary,
} from '@/lib/seed-data';

function fmtCurrency(n: number): string {
  if (Math.abs(n) >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (Math.abs(n) >= 1_000) return `$${(n / 1_000).toFixed(0)}K`;
  return `$${n.toLocaleString()}`;
}

function fmtPct(n: number): string {
  return `${n.toFixed(1)}%`;
}

export default function FinancialOverviewPage() {
  const properties = React.useMemo(() => generateProperties(), []);

  const financialData = React.useMemo(
    () =>
      aggregateFinancials(properties, 12).map((d) => ({
        month: d.label,
        income: d.income,
        expense: d.expense,
        noi: d.noi,
      })),
    [properties]
  );

  const summaries = React.useMemo(
    () => generatePropertyFinancialSummaries(),
    []
  );

  // Portfolio-level KPIs from latest month
  const totals = React.useMemo(() => {
    return summaries.reduce(
      (acc, s) => ({
        grossRevenue: acc.grossRevenue + s.grossRevenue,
        totalExpenses: acc.totalExpenses + s.totalExpenses,
        noi: acc.noi + s.noi,
        cashFlow: acc.cashFlow + s.cashFlow,
      }),
      { grossRevenue: 0, totalExpenses: 0, noi: 0, cashFlow: 0 }
    );
  }, [summaries]);

  const noiMargin =
    totals.grossRevenue > 0
      ? Math.round((totals.noi / totals.grossRevenue) * 1000) / 10
      : 0;

  const columns: ColumnDef<PropertyFinancialSummary>[] = [
    {
      key: 'propertyName',
      label: 'Property',
      sortable: true,
      render: (v, row) => (
        <div>
          <p className="font-medium text-[#e8eaed]">{String(v)}</p>
          <p className="text-xs text-[#8c939e]">
            {row.city}, {row.state} &middot; {row.totalUnits} units
          </p>
        </div>
      ),
    },
    {
      key: 'grossRevenue',
      label: 'Gross Revenue',
      sortable: true,
      className: 'text-right',
      render: (v) => (
        <span className="tabular-nums font-mono">{fmtCurrency(Number(v))}</span>
      ),
    },
    {
      key: 'totalExpenses',
      label: 'Expenses',
      sortable: true,
      className: 'text-right',
      render: (v) => (
        <span className="tabular-nums font-mono text-[#f5a623]">
          {fmtCurrency(Number(v))}
        </span>
      ),
    },
    {
      key: 'noi',
      label: 'NOI',
      sortable: true,
      className: 'text-right',
      render: (v) => (
        <span
          className={[
            'tabular-nums font-mono font-medium',
            Number(v) >= 0 ? 'text-[#22c97a]' : 'text-[#e8504a]',
          ].join(' ')}
        >
          {fmtCurrency(Number(v))}
        </span>
      ),
    },
    {
      key: 'noiMargin',
      label: 'NOI Margin',
      sortable: true,
      className: 'text-right',
      render: (v) => (
        <span className="tabular-nums font-mono">{fmtPct(Number(v))}</span>
      ),
    },
    {
      key: 'cashFlow',
      label: 'Cash Flow',
      sortable: true,
      className: 'text-right',
      render: (v) => (
        <span
          className={[
            'tabular-nums font-mono',
            Number(v) >= 0 ? 'text-[#22c97a]' : 'text-[#e8504a]',
          ].join(' ')}
        >
          {fmtCurrency(Number(v))}
        </span>
      ),
    },
    {
      key: 'occupancyRate',
      label: 'Occupancy',
      sortable: true,
      className: 'text-right',
      render: (v) => {
        const pct = Number(v);
        const variant =
          pct >= 95 ? 'success' : pct >= 85 ? 'default' : 'warning';
        const label =
          pct >= 95 ? 'HIGH' : pct >= 85 ? 'ACTIVE' : 'WATCH';
        return (
          <div className="flex items-center justify-end gap-2">
            <span className="tabular-nums font-mono text-xs text-[#8c939e]">
              {fmtPct(pct)}
            </span>
            <StatusBadge status={label} variant={variant} />
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div>
        <h1 className="font-display text-2xl font-semibold text-[#e8eaed]">
          Financial Overview
        </h1>
        <p className="mt-0.5 text-sm text-[#8c939e]">
          Portfolio-level income, expenses, and net operating income
        </p>
      </div>

      {/* ── KPI Row ────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <KpiCard
          title="Gross Revenue"
          value={fmtCurrency(totals.grossRevenue)}
          subtitle="Current month"
          icon={DollarSign}
          variant="default"
          trend={{ value: 3.2, isPositive: true }}
        />
        <KpiCard
          title="Total Expenses"
          value={fmtCurrency(totals.totalExpenses)}
          subtitle="Current month"
          icon={ArrowDown}
          variant="warning"
          trend={{ value: 1.8, isPositive: false }}
        />
        <KpiCard
          title="NOI"
          value={fmtCurrency(totals.noi)}
          subtitle="Net Operating Income"
          icon={TrendingUp}
          variant="success"
          trend={{ value: 5.1, isPositive: true }}
        />
        <KpiCard
          title="NOI Margin"
          value={fmtPct(noiMargin)}
          subtitle="Income efficiency"
          icon={Percent}
          variant="success"
          trend={{ value: 0.8, isPositive: true }}
        />
        <KpiCard
          title="Cash Flow"
          value={fmtCurrency(totals.cashFlow)}
          subtitle="After debt service"
          icon={Banknote}
          variant={totals.cashFlow >= 0 ? 'success' : 'danger'}
          trend={{ value: 2.3, isPositive: totals.cashFlow >= 0 }}
        />
      </div>

      {/* ── Income vs Expense Chart ────────────────────────────────────────── */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle>Income vs Expenses — 12 Months</CardTitle>
          <p className="text-xs text-[#8c939e]">Portfolio aggregate</p>
        </CardHeader>
        <CardContent className="pt-0">
          <IncomeExpenseChart data={financialData} height={300} />
        </CardContent>
      </Card>

      {/* ── Property Summaries Table ───────────────────────────────────────── */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle>Property Financial Summaries</CardTitle>
          <p className="text-xs text-[#8c939e]">
            Current month performance by property
          </p>
        </CardHeader>
        <CardContent className="pt-0">
          <DataTable<PropertyFinancialSummary>
            columns={columns}
            data={summaries}
            searchKey="propertyName"
            pageSize={10}
            emptyMessage="No financial data available."
          />
        </CardContent>
      </Card>
    </div>
  );
}
