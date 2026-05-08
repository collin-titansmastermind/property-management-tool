'use client';

import * as React from 'react';
import { AlertTriangle, Clock, AlertOctagon, DollarSign } from 'lucide-react';
import { KpiCard } from '@/components/shared/kpi-card';
import { DataTable, type ColumnDef } from '@/components/shared/data-table';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  generateDelinquentTenants,
  type DelinquentTenant,
} from '@/lib/seed-data';

function fmtCurrency(n: number): string {
  if (Math.abs(n) >= 1_000) return `$${(n / 1_000).toFixed(1)}K`;
  return `$${n.toLocaleString()}`;
}

function fmtDate(s: string): string {
  return new Date(s).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: '2-digit',
  });
}

function StatusChip({ status }: { status: DelinquentTenant['status'] }) {
  const CONFIG = {
    '30_DAY':  { label: '30 Day',   className: 'bg-[#f5a623]/10 text-[#f5a623] border-[#f5a623]/20' },
    '60_DAY':  { label: '60 Day',   className: 'bg-[#e8504a]/10 text-[#e8504a] border-[#e8504a]/20' },
    '90_PLUS': { label: '90+ Day',  className: 'bg-[#e8504a]/15 text-[#e8504a] border-[#e8504a]/30 font-semibold' },
    'EVICTION':{ label: 'Eviction', className: 'bg-[#e8504a]/20 text-[#e8504a] border-[#e8504a]/40 font-bold' },
  } as const;

  const cfg = CONFIG[status];
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs',
        cfg.className
      )}
    >
      {cfg.label}
    </span>
  );
}

type AgingFilter = 'ALL' | '30_DAY' | '60_DAY' | '90_PLUS' | 'EVICTION';

export default function DelinquencyPage() {
  const allTenants = React.useMemo(() => generateDelinquentTenants(), []);
  const [agingFilter, setAgingFilter] = React.useState<AgingFilter>('ALL');

  const filtered = React.useMemo(() => {
    if (agingFilter === 'ALL') return allTenants;
    return allTenants.filter((t) => t.status === agingFilter);
  }, [allTenants, agingFilter]);

  // Sort by balance descending by default
  const sorted = React.useMemo(
    () => [...filtered].sort((a, b) => b.balance - a.balance),
    [filtered]
  );

  const kpi = React.useMemo(() => {
    const total = allTenants.reduce((s, t) => s + t.balance, 0);
    const d30 = allTenants.filter((t) => t.status === '30_DAY').reduce((s, t) => s + t.balance, 0);
    const d60 = allTenants.filter((t) => t.status === '60_DAY').reduce((s, t) => s + t.balance, 0);
    const d90 = allTenants
      .filter((t) => t.status === '90_PLUS' || t.status === 'EVICTION')
      .reduce((s, t) => s + t.balance, 0);
    const count = allTenants.length;
    return { total, d30, d60, d90, count };
  }, [allTenants]);

  const AGING_BTNS: { value: AgingFilter; label: string }[] = [
    { value: 'ALL', label: 'All Delinquent' },
    { value: '30_DAY', label: '30 Day' },
    { value: '60_DAY', label: '60 Day' },
    { value: '90_PLUS', label: '90+ Day' },
    { value: 'EVICTION', label: 'Eviction' },
  ];

  const columns: ColumnDef<DelinquentTenant>[] = [
    {
      key: 'propertyName',
      label: 'Property',
      sortable: true,
      render: (v, row) => (
        <div>
          <p className="font-medium text-[#e8eaed] text-sm">{String(v)}</p>
          <p className="text-xs text-[#8c939e]">Unit #{row.unitNumber}</p>
        </div>
      ),
    },
    {
      key: 'tenantName',
      label: 'Tenant',
      sortable: true,
      render: (v) => <span className="text-sm text-[#e8eaed]">{String(v)}</span>,
    },
    {
      key: 'balance',
      label: 'Balance Owed',
      sortable: true,
      className: 'text-right',
      render: (v) => (
        <span className="tabular-nums font-mono font-semibold text-[#e8504a]">
          {fmtCurrency(Number(v))}
        </span>
      ),
    },
    {
      key: 'daysPastDue',
      label: 'Days Past Due',
      sortable: true,
      className: 'text-right',
      render: (v) => {
        const days = Number(v);
        return (
          <span
            className={cn(
              'tabular-nums font-mono text-sm font-medium',
              days >= 90 ? 'text-[#e8504a]' : days >= 60 ? 'text-[#e8504a]/80' : 'text-[#f5a623]'
            )}
          >
            {days}d
          </span>
        );
      },
    },
    {
      key: 'lastPaymentDate',
      label: 'Last Payment',
      sortable: true,
      render: (v, row) => (
        <div>
          <p className="text-sm text-[#8c939e] tabular-nums">{fmtDate(String(v))}</p>
          <p className="text-xs text-[#555c66]">{fmtCurrency(row.lastPaymentAmount as number)}</p>
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (v) => <StatusChip status={v as DelinquentTenant['status']} />,
    },
  ];

  return (
    <div className="space-y-6">
      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div>
        <h1 className="font-display text-2xl font-semibold text-[#e8eaed]">
          Delinquency Tracker
        </h1>
        <p className="mt-0.5 text-sm text-[#8c939e]">
          Monitor outstanding balances and aged delinquencies across the portfolio
        </p>
      </div>

      {/* ── KPI Row ────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiCard
          title="Total Delinquent"
          value={fmtCurrency(kpi.total)}
          subtitle={`${kpi.count} tenants`}
          icon={DollarSign}
          variant="danger"
        />
        <KpiCard
          title="30-Day"
          value={fmtCurrency(kpi.d30)}
          subtitle={`${allTenants.filter((t) => t.status === '30_DAY').length} tenants`}
          icon={Clock}
          variant="warning"
        />
        <KpiCard
          title="60-Day"
          value={fmtCurrency(kpi.d60)}
          subtitle={`${allTenants.filter((t) => t.status === '60_DAY').length} tenants`}
          icon={AlertTriangle}
          variant="danger"
        />
        <KpiCard
          title="90+ / Eviction"
          value={fmtCurrency(kpi.d90)}
          subtitle={`${allTenants.filter((t) => t.status === '90_PLUS' || t.status === 'EVICTION').length} tenants`}
          icon={AlertOctagon}
          variant="danger"
        />
      </div>

      {/* ── Aging Breakdown Bar ────────────────────────────────────────────── */}
      {kpi.total > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Delinquency by Aging Bucket</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="space-y-3">
              {[
                { label: '30 Day', amount: kpi.d30, color: '#f5a623' },
                { label: '60 Day', amount: kpi.d60, color: '#e8504a' },
                { label: '90+ Day / Eviction', amount: kpi.d90, color: '#e8504a' },
              ].map(({ label, amount, color }) => {
                const pct = kpi.total > 0 ? (amount / kpi.total) * 100 : 0;
                return (
                  <div key={label} className="flex items-center gap-3">
                    <span className="w-36 text-xs text-[#8c939e] shrink-0">{label}</span>
                    <div className="flex-1 h-2 rounded-full bg-[#22272f] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${pct}%`, backgroundColor: color }}
                      />
                    </div>
                    <span className="w-20 text-right tabular-nums font-mono text-xs text-[#e8eaed] shrink-0">
                      {fmtCurrency(amount)}
                    </span>
                    <span className="w-12 text-right tabular-nums font-mono text-xs text-[#555c66] shrink-0">
                      {pct.toFixed(0)}%
                    </span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── Table ──────────────────────────────────────────────────────────── */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle>Delinquent Accounts</CardTitle>
            <div className="flex flex-wrap gap-1.5">
              {AGING_BTNS.map((btn) => (
                <Button
                  key={btn.value}
                  variant={agingFilter === btn.value ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setAgingFilter(btn.value)}
                  className="h-7 px-3 text-xs"
                >
                  {btn.label}
                  {btn.value !== 'ALL' && (
                    <span className="ml-1.5 tabular-nums opacity-60">
                      {allTenants.filter((t) => t.status === btn.value).length}
                    </span>
                  )}
                </Button>
              ))}
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          <DataTable<DelinquentTenant>
            columns={columns}
            data={sorted}
            searchKey="tenantName"
            pageSize={10}
            emptyMessage="No delinquent accounts in this category."
          />
        </CardContent>
      </Card>
    </div>
  );
}
