'use client';

import * as React from 'react';
import {
  Building2,
  DoorOpen,
  DollarSign,
  CalendarClock,
  TrendingUp,
  TrendingDown,
} from 'lucide-react';
import { KpiCard } from '@/components/shared/kpi-card';
import { OccupancyDonut } from '@/components/charts/occupancy-donut';
import { NoiTrendChart } from '@/components/charts/noi-trend-chart';
import { DataTable, type ColumnDef } from '@/components/shared/data-table';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  generateProperties,
  generateOccupancySnapshots,
  aggregateOccupancy,
  type Property,
} from '@/lib/seed-data';

function fmtPct(n: number): string {
  return `${n.toFixed(1)}%`;
}

function fmtCurrency(n: number): string {
  if (Math.abs(n) >= 1_000) return `$${(n / 1_000).toFixed(1)}K`;
  return `$${n.toLocaleString()}`;
}

interface PropertyOccupancyRow {
  [key: string]: unknown;
  propertyId: number;
  propertyName: string;
  city: string;
  state: string;
  totalUnits: number;
  occupiedUnits: number;
  vacantUnits: number;
  occupancyRate: number;
  avgRent: number;
  expiring30: number;
  expiring60: number;
  trend: number; // month-over-month delta
}

export default function OccupancyPage() {
  const properties = React.useMemo(() => generateProperties(), []);

  const rows: PropertyOccupancyRow[] = React.useMemo(() => {
    return properties.map((prop: Property) => {
      const snaps = generateOccupancySnapshots(prop.id, 2);
      const latest = snaps[snaps.length - 1];
      const prev = snaps[snaps.length - 2];
      const trend = latest.occupancyRate - (prev?.occupancyRate ?? latest.occupancyRate);

      return {
        propertyId: prop.id,
        propertyName: prop.name,
        city: prop.city,
        state: prop.state,
        totalUnits: latest.totalUnits,
        occupiedUnits: latest.occupiedUnits,
        vacantUnits: latest.totalUnits - latest.occupiedUnits,
        occupancyRate: latest.occupancyRate,
        avgRent: latest.avgRent,
        expiring30: latest.leasesExpiring30,
        expiring60: latest.leasesExpiring60,
        trend,
      };
    });
  }, [properties]);

  const portfolio = React.useMemo(
    () => aggregateOccupancy(properties),
    [properties]
  );

  const avgRent = React.useMemo(() => {
    const total = rows.reduce((s, r) => s + r.avgRent, 0);
    return rows.length > 0 ? Math.round(total / rows.length) : 0;
  }, [rows]);

  const totalExpiring30 = rows.reduce((s, r) => s + r.expiring30, 0);
  const totalExpiring60 = rows.reduce((s, r) => s + r.expiring60, 0);

  // Occupancy trend sparkline (12 months of portfolio avg)
  const trendData = React.useMemo(() => {
    const months = 12;
    return Array.from({ length: months }, (_, i) => {
      const monthSnaps = properties.map((p) => {
        const snaps = generateOccupancySnapshots(p.id, months);
        return snaps[i];
      });
      const totalOcc = monthSnaps.reduce((s, sn) => s + (sn?.occupiedUnits ?? 0), 0);
      const totalUnits = monthSnaps.reduce((s, sn) => s + (sn?.totalUnits ?? 0), 0);
      return {
        month: `Mo ${i + 1}`,
        noi: totalUnits > 0 ? Math.round((totalOcc / totalUnits) * 1000) / 10 : 0,
        budget: 92,
      };
    });
  }, [properties]);

  const columns: ColumnDef<PropertyOccupancyRow>[] = [
    {
      key: 'propertyName',
      label: 'Property',
      sortable: true,
      render: (v, row) => (
        <div>
          <p className="font-medium text-[#e8eaed]">{String(v)}</p>
          <p className="text-xs text-[#8c939e]">
            {row.city}, {row.state}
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
        <span className="tabular-nums font-mono text-sm">{String(v)}</span>
      ),
    },
    {
      key: 'occupiedUnits',
      label: 'Occupied',
      sortable: true,
      className: 'text-right',
      render: (v) => (
        <span className="tabular-nums font-mono text-sm text-[#22c97a]">{String(v)}</span>
      ),
    },
    {
      key: 'vacantUnits',
      label: 'Vacant',
      sortable: true,
      className: 'text-right',
      render: (v) => (
        <span className="tabular-nums font-mono text-sm text-[#f5a623]">{String(v)}</span>
      ),
    },
    {
      key: 'occupancyRate',
      label: 'Occupancy %',
      sortable: true,
      className: 'text-right',
      render: (v) => {
        const pct = Number(v);
        return (
          <span
            className={[
              'tabular-nums font-mono font-semibold',
              pct >= 95 ? 'text-[#22c97a]' : pct >= 85 ? 'text-[#e8eaed]' : 'text-[#e8504a]',
            ].join(' ')}
          >
            {fmtPct(pct)}
          </span>
        );
      },
    },
    {
      key: 'avgRent',
      label: 'Avg Rent',
      sortable: true,
      className: 'text-right',
      render: (v) => (
        <span className="tabular-nums font-mono text-sm">{fmtCurrency(Number(v))}</span>
      ),
    },
    {
      key: 'expiring30',
      label: '30-Day Expiring',
      sortable: true,
      className: 'text-right',
      render: (v) => {
        const n = Number(v);
        return (
          <span className={['tabular-nums font-mono text-sm', n > 0 ? 'text-[#f5a623]' : 'text-[#8c939e]'].join(' ')}>
            {n}
          </span>
        );
      },
    },
    {
      key: 'trend',
      label: 'MoM Trend',
      sortable: true,
      className: 'text-right',
      render: (v) => {
        const n = Number(v);
        return (
          <div className="flex items-center justify-end gap-1">
            {n >= 0 ? (
              <TrendingUp className="h-3.5 w-3.5 text-[#22c97a]" />
            ) : (
              <TrendingDown className="h-3.5 w-3.5 text-[#e8504a]" />
            )}
            <span
              className={[
                'tabular-nums font-mono text-xs',
                n >= 0 ? 'text-[#22c97a]' : 'text-[#e8504a]',
              ].join(' ')}
            >
              {n >= 0 ? '+' : ''}{n.toFixed(1)}pp
            </span>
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
          Occupancy Dashboard
        </h1>
        <p className="mt-0.5 text-sm text-[#8c939e]">
          Occupancy rates, vacancy tracking, and lease expirations
        </p>
      </div>

      {/* ── KPI Row ────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <KpiCard
          title="Portfolio Occupancy"
          value={fmtPct(portfolio.rate)}
          subtitle={`${portfolio.occupied} of ${portfolio.total} units`}
          icon={Building2}
          variant="success"
          trend={{ value: 1.2, isPositive: true }}
        />
        <KpiCard
          title="Vacant Units"
          value={String(portfolio.vacant)}
          subtitle="Across all properties"
          icon={DoorOpen}
          variant="warning"
        />
        <KpiCard
          title="Avg Rent / Unit"
          value={`$${avgRent.toLocaleString()}`}
          subtitle="Occupied units"
          icon={DollarSign}
          variant="default"
          trend={{ value: 2.1, isPositive: true }}
        />
        <KpiCard
          title="30-Day Expirations"
          value={String(totalExpiring30)}
          subtitle="Leases expiring"
          icon={CalendarClock}
          variant={totalExpiring30 > 5 ? 'warning' : 'default'}
        />
        <KpiCard
          title="60-Day Expirations"
          value={String(totalExpiring60)}
          subtitle="Leases expiring"
          icon={CalendarClock}
          variant={totalExpiring60 > 8 ? 'warning' : 'default'}
        />
      </div>

      {/* ── Charts Row ─────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle>Portfolio Occupancy</CardTitle>
            <p className="text-xs text-[#8c939e]">
              {portfolio.occupied} occupied / {portfolio.vacant} vacant
            </p>
          </CardHeader>
          <CardContent className="pt-0">
            <OccupancyDonut
              occupied={portfolio.occupied}
              vacant={portfolio.vacant}
              height={260}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle>Occupancy Trend</CardTitle>
            <p className="text-xs text-[#8c939e]">
              12-month portfolio occupancy vs 92% target
            </p>
          </CardHeader>
          <CardContent className="pt-0">
            <NoiTrendChart data={trendData} height={260} />
          </CardContent>
        </Card>
      </div>

      {/* ── Properties Table ───────────────────────────────────────────────── */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle>Properties by Occupancy</CardTitle>
          <p className="text-xs text-[#8c939e]">
            Current month — sorted by occupancy rate
          </p>
        </CardHeader>
        <CardContent className="pt-0">
          <DataTable<PropertyOccupancyRow>
            columns={columns}
            data={rows}
            searchKey="propertyName"
            pageSize={10}
            emptyMessage="No occupancy data available."
          />
        </CardContent>
      </Card>
    </div>
  );
}
