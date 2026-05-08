'use client';

import * as React from 'react';
import { DoorOpen, CheckCircle2, AlertCircle, Clock } from 'lucide-react';
import { KpiCard } from '@/components/shared/kpi-card';
import { DataTable, type ColumnDef } from '@/components/shared/data-table';
import { StatusBadge } from '@/components/shared/status-badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import {
  generateProperties,
  generateRentalUnits,
  type RentalUnit,
} from '@/lib/seed-data';

function fmtCurrency(n: number): string {
  return `$${n.toLocaleString()}`;
}

type StatusFilter = 'ALL' | 'OCCUPIED' | 'VACANT' | 'NOTICE' | 'PENDING';
type TypeFilter = 'ALL' | RentalUnit['type'];

export default function UnitsPage() {
  const properties = React.useMemo(() => generateProperties(), []);

  const allUnits: RentalUnit[] = React.useMemo(() => {
    return properties.flatMap((p) =>
      generateRentalUnits(p.id, Math.min(p.totalUnits, 32))
    );
  }, [properties]);

  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>('ALL');
  const [typeFilter, setTypeFilter] = React.useState<TypeFilter>('ALL');

  const filteredUnits = React.useMemo(() => {
    return allUnits.filter((u) => {
      const statusOk = statusFilter === 'ALL' || u.status === statusFilter;
      const typeOk = typeFilter === 'ALL' || u.type === typeFilter;
      return statusOk && typeOk;
    });
  }, [allUnits, statusFilter, typeFilter]);

  const stats = React.useMemo(() => {
    const total = allUnits.length;
    const occupied = allUnits.filter((u) => u.status === 'OCCUPIED').length;
    const vacant = allUnits.filter((u) => u.status === 'VACANT').length;
    const notice = allUnits.filter((u) => u.status === 'NOTICE').length;
    const pending = allUnits.filter((u) => u.status === 'PENDING').length;
    const avgMarketRent =
      allUnits.length > 0
        ? Math.round(allUnits.reduce((s, u) => s + u.marketRent, 0) / allUnits.length)
        : 0;
    return { total, occupied, vacant, notice, pending, avgMarketRent };
  }, [allUnits]);

  const STATUS_BUTTONS: { value: StatusFilter; label: string; color: string }[] = [
    { value: 'ALL', label: 'All Units', color: '' },
    { value: 'OCCUPIED', label: 'Occupied', color: 'text-[#22c97a]' },
    { value: 'VACANT', label: 'Vacant', color: 'text-[#f5a623]' },
    { value: 'NOTICE', label: 'Notice', color: 'text-[#9b7aff]' },
    { value: 'PENDING', label: 'Pending', color: 'text-[#3d7fff]' },
  ];

  const TYPE_BUTTONS: { value: TypeFilter; label: string }[] = [
    { value: 'ALL', label: 'All Types' },
    { value: 'Studio', label: 'Studio' },
    { value: '1BR', label: '1BR' },
    { value: '2BR', label: '2BR' },
    { value: '3BR', label: '3BR' },
    { value: '4BR', label: '4BR' },
  ];

  const columns: ColumnDef<RentalUnit>[] = [
    {
      key: 'unitNumber',
      label: 'Unit',
      sortable: true,
      render: (v, row) => (
        <div>
          <span className="font-mono font-medium text-[#e8eaed]">#{String(v)}</span>
          <p className="text-xs text-[#8c939e] truncate max-w-[140px]">{row.propertyName}</p>
        </div>
      ),
    },
    {
      key: 'type',
      label: 'Type',
      sortable: true,
      render: (v) => (
        <Badge variant="secondary" className="font-mono text-xs">
          {String(v)}
        </Badge>
      ),
    },
    {
      key: 'sqft',
      label: 'SqFt',
      sortable: true,
      className: 'text-right',
      render: (v) => (
        <span className="tabular-nums font-mono text-sm text-[#8c939e]">
          {Number(v).toLocaleString()}
        </span>
      ),
    },
    {
      key: 'marketRent',
      label: 'Market Rent',
      sortable: true,
      className: 'text-right',
      render: (v) => (
        <span className="tabular-nums font-mono text-sm">{fmtCurrency(Number(v))}</span>
      ),
    },
    {
      key: 'currentRent',
      label: 'Current Rent',
      sortable: true,
      className: 'text-right',
      render: (v, row) => {
        const current = Number(v);
        const market = row.marketRent as number;
        if (current === 0) {
          return <span className="text-[#555c66] tabular-nums font-mono text-sm">—</span>;
        }
        const diff = current - market;
        return (
          <div className="flex flex-col items-end">
            <span className="tabular-nums font-mono text-sm">{fmtCurrency(current)}</span>
            {diff !== 0 && (
              <span className={['text-xs tabular-nums', diff > 0 ? 'text-[#22c97a]' : 'text-[#f5a623]'].join(' ')}>
                {diff > 0 ? '+' : ''}{fmtCurrency(diff)}
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (v) => <StatusBadge status={String(v)} />,
    },
    {
      key: 'tenantName',
      label: 'Tenant',
      render: (v) =>
        v ? (
          <span className="text-sm text-[#e8eaed]">{String(v)}</span>
        ) : (
          <span className="text-sm text-[#555c66]">—</span>
        ),
    },
    {
      key: 'leaseEnd',
      label: 'Lease End',
      sortable: true,
      render: (v) => {
        if (!v) return <span className="text-[#555c66] text-sm">—</span>;
        const date = new Date(String(v));
        const daysLeft = Math.round((date.getTime() - Date.now()) / 86400000);
        const isExpiring = daysLeft >= 0 && daysLeft <= 90;
        return (
          <div className="flex flex-col items-start">
            <span className="tabular-nums text-sm text-[#8c939e]">
              {date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' })}
            </span>
            {isExpiring && (
              <span className="text-xs text-[#f5a623]">{daysLeft}d left</span>
            )}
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
          Unit Management
        </h1>
        <p className="mt-0.5 text-sm text-[#8c939e]">
          Manage all rental units across your portfolio
        </p>
      </div>

      {/* ── Summary KPIs ───────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiCard
          title="Total Units"
          value={String(stats.total)}
          subtitle="Across all properties"
          icon={DoorOpen}
          variant="default"
        />
        <KpiCard
          title="Occupied"
          value={String(stats.occupied)}
          subtitle={`${Math.round((stats.occupied / stats.total) * 100)}% of portfolio`}
          icon={CheckCircle2}
          variant="success"
        />
        <KpiCard
          title="Vacant"
          value={String(stats.vacant)}
          subtitle="Available now"
          icon={AlertCircle}
          variant="warning"
        />
        <KpiCard
          title="Avg Market Rent"
          value={`$${stats.avgMarketRent.toLocaleString()}`}
          subtitle="Per unit / month"
          icon={Clock}
          variant="default"
          trend={{ value: 2.8, isPositive: true }}
        />
      </div>

      {/* ── Filters ────────────────────────────────────────────────────────── */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-1.5">
              {STATUS_BUTTONS.map((btn) => (
                <Button
                  key={btn.value}
                  variant={statusFilter === btn.value ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setStatusFilter(btn.value)}
                  className={cn(
                    'h-7 px-3 text-xs',
                    statusFilter !== btn.value && btn.color
                  )}
                >
                  {btn.label}
                  {btn.value !== 'ALL' && (
                    <span className="ml-1.5 tabular-nums opacity-60">
                      {allUnits.filter((u) => u.status === btn.value).length}
                    </span>
                  )}
                </Button>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {TYPE_BUTTONS.map((btn) => (
                <Button
                  key={btn.value}
                  variant={typeFilter === btn.value ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setTypeFilter(btn.value)}
                  className="h-7 px-3 text-xs font-mono"
                >
                  {btn.label}
                </Button>
              ))}
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          <DataTable<RentalUnit>
            columns={columns}
            data={filteredUnits}
            searchKey="tenantName"
            pageSize={12}
            emptyMessage="No units match the current filters."
          />
        </CardContent>
      </Card>
    </div>
  );
}
