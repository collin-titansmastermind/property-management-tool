'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import {
  Activity,
  DollarSign,
  TrendingUp,
  Building2,
  AlertTriangle,
  ChevronRight,
  PanelRightOpen,
  PanelRightClose,
} from 'lucide-react';
import { KpiCard } from '@/components/shared/kpi-card';
import { DataTable, type ColumnDef } from '@/components/shared/data-table';
import { StatusBadge } from '@/components/shared/status-badge';
import { VarianceBadge } from '@/components/shared/variance-badge';
import { AlertPanel } from '@/components/modules/tracking/alert-panel';
import { Button } from '@/components/ui/button';
import {
  generatePortfolioTrackingRows,
  generateAlerts,
  type TrackingPropertyRow,
} from '@/lib/seed-data';

// ── Helpers ─────────────────────────────────────────────────────────────────

function fmtCurrency(n: number): string {
  const abs = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${sign}$${(abs / 1_000).toFixed(0)}K`;
  return `${sign}$${abs.toLocaleString()}`;
}

// ── Columns ─────────────────────────────────────────────────────────────────

const COLUMNS: ColumnDef<TrackingPropertyRow>[] = [
  {
    key: 'propertyName',
    label: 'Property',
    sortable: true,
    render: (_, row) => (
      <div>
        <p className="text-sm font-medium text-[var(--foreground)]">{row.propertyName as string}</p>
        <p className="text-xs text-[var(--muted-foreground)]">
          {row.city as string}, {row.state as string}
        </p>
      </div>
    ),
  },
  {
    key: 'totalUnits',
    label: 'Units',
    sortable: true,
    className: 'text-right',
    render: (v) => (
      <span className="tabular-nums font-mono text-sm">{v as number}</span>
    ),
  },
  {
    key: 'occupancyPct',
    label: 'Occupancy',
    sortable: true,
    className: 'text-right',
    render: (v) => (
      <span className="tabular-nums font-mono text-sm">{(v as number).toFixed(1)}%</span>
    ),
  },
  {
    key: 'noi',
    label: 'NOI',
    sortable: true,
    className: 'text-right',
    render: (v) => (
      <span className="tabular-nums font-mono text-sm">{fmtCurrency(v as number)}</span>
    ),
  },
  {
    key: 'budget',
    label: 'Budget',
    sortable: true,
    className: 'text-right',
    render: (v) => (
      <span className="tabular-nums font-mono text-sm text-[var(--muted-foreground)]">
        {fmtCurrency(v as number)}
      </span>
    ),
  },
  {
    key: 'varianceDollar',
    label: 'Variance',
    sortable: true,
    className: 'text-right',
    render: (_, row) => (
      <VarianceBadge
        actual={row.noi as number}
        budget={row.budget as number}
        higherIsBetter={true}
      />
    ),
  },
  {
    key: 'status',
    label: 'Status',
    render: (v) => {
      const statusMap: Record<string, string> = {
        on_track: 'ACTIVE',
        watch: 'WATCH',
        alert: 'OVERDUE',
      };
      return <StatusBadge status={statusMap[v as string] ?? 'ACTIVE'} />;
    },
  },
  {
    key: 'propertyId',
    label: '',
    render: () => (
      <ChevronRight className="h-4 w-4 text-[var(--muted-foreground)]" />
    ),
  },
];

// ── Page ─────────────────────────────────────────────────────────────────────

export default function TrackingPage() {
  const router = useRouter();
  const [rows] = React.useState<TrackingPropertyRow[]>(() => generatePortfolioTrackingRows());
  const [alerts] = React.useState(() => generateAlerts());
  const [alertPanelOpen, setAlertPanelOpen] = React.useState(true);

  // Portfolio KPIs
  const portfolioNoi = rows.reduce((s, r) => s + r.noi, 0);
  const avgOccupancy = rows.length > 0
    ? rows.reduce((s, r) => s + r.occupancyPct, 0) / rows.length
    : 0;
  const totalBudget = rows.reduce((s, r) => s + r.budget, 0);
  const totalVariance = portfolioNoi - totalBudget;
  const activeAlerts = alerts.filter((a) => !a.isRead).length;

  return (
    <div className="flex h-[calc(100vh-57px)] overflow-hidden">
      {/* ── Main content ────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-auto min-w-0">
        <div className="p-6 space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-xl font-semibold text-[var(--foreground)]">
                Portfolio Tracking
              </h1>
              <p className="text-sm text-[var(--muted-foreground)] mt-0.5">
                Budget vs actuals across all properties
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="gap-1.5 text-xs"
              onClick={() => setAlertPanelOpen((v) => !v)}
            >
              {alertPanelOpen ? (
                <>
                  <PanelRightClose className="h-4 w-4" />
                  Hide Alerts
                </>
              ) : (
                <>
                  <PanelRightOpen className="h-4 w-4" />
                  Show Alerts
                  {activeAlerts > 0 && (
                    <span className="ml-1 rounded-full bg-[#e8504a] text-white text-[10px] font-bold w-4 h-4 flex items-center justify-center">
                      {activeAlerts}
                    </span>
                  )}
                </>
              )}
            </Button>
          </div>

          {/* KPI row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard
              title="Portfolio NOI"
              value={fmtCurrency(portfolioNoi)}
              icon={DollarSign}
              subtitle="Month-to-date"
              trend={{ value: 3.2, isPositive: true }}
            />
            <KpiCard
              title="Avg Occupancy"
              value={`${avgOccupancy.toFixed(1)}%`}
              icon={Building2}
              subtitle="Across all properties"
              variant={avgOccupancy >= 90 ? 'success' : avgOccupancy >= 80 ? 'warning' : 'danger'}
            />
            <KpiCard
              title="Revenue vs Budget"
              value={totalVariance >= 0 ? `+${fmtCurrency(totalVariance)}` : fmtCurrency(totalVariance)}
              icon={TrendingUp}
              subtitle="YTD variance"
              variant={totalVariance >= 0 ? 'success' : 'danger'}
            />
            <KpiCard
              title="Active Alerts"
              value={activeAlerts}
              icon={AlertTriangle}
              subtitle={`${alerts.length} total alerts`}
              variant={activeAlerts > 3 ? 'danger' : activeAlerts > 0 ? 'warning' : 'success'}
            />
          </div>

          {/* Properties table */}
          <div>
            <h2 className="text-sm font-semibold text-[var(--foreground)] mb-3">
              All Properties
            </h2>
            <DataTable
              columns={COLUMNS}
              data={rows}
              searchKey="propertyName"
              pageSize={10}
              onRowClick={(row) => router.push(`/dashboard/tracking/${row.propertyId}`)}
            />
          </div>
        </div>
      </div>

      {/* ── Alert panel ─────────────────────────────────────────────────── */}
      {alertPanelOpen && (
        <div className="w-[300px] shrink-0 border-l border-[var(--border)] flex flex-col overflow-hidden">
          <AlertPanel alerts={alerts} className="flex-1" />
        </div>
      )}
    </div>
  );
}
