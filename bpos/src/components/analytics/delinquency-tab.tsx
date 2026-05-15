'use client';

import * as React from 'react';
import { AlertTriangle, DollarSign, Clock, ShieldAlert } from 'lucide-react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { KpiCard } from '@/components/shared/kpi-card';
import { DataTable, type ColumnDef } from '@/components/shared/data-table';
import { InsightCard } from './insight-card';
import { generateDelinquentTenants, type DelinquentTenant } from '@/lib/seed-data';

// ── Formatting ─────────────────────────────────────────────────────────────────

function fmtCurrency(n: number): string {
  if (Math.abs(n) >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (Math.abs(n) >= 1_000) return `$${(n / 1_000).toFixed(1)}K`;
  return `$${n.toLocaleString()}`;
}

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

// ── Status badge config ────────────────────────────────────────────────────────

type StatusVariant = 'warning' | 'info' | 'destructive' | 'secondary';

const STATUS_CONFIG: Record<
  DelinquentTenant['status'],
  { label: string; variant: StatusVariant; className: string }
> = {
  '30_DAY': {
    label: '30 Day',
    variant: 'warning',
    className: 'bg-[#f5a623]/15 text-[#f5a623] border-transparent',
  },
  '60_DAY': {
    label: '60 Day',
    variant: 'info',
    className: 'bg-[#f97316]/15 text-[#f97316] border-transparent',
  },
  '90_PLUS': {
    label: '90+ Day',
    variant: 'destructive',
    className: 'bg-[#e8504a]/20 text-[#e8504a] border-transparent',
  },
  EVICTION: {
    label: 'Eviction',
    variant: 'destructive',
    className: 'bg-[#991b1b]/20 text-[#fca5a5] border border-[#e8504a]/40',
  },
};

// ── Component ──────────────────────────────────────────────────────────────────

export function DelinquencyTab() {
  const tenants = React.useMemo(() => generateDelinquentTenants(), []);

  // Aging buckets
  const aging = React.useMemo(() => {
    const bucket30 = tenants.filter((t) => t.status === '30_DAY');
    const bucket60 = tenants.filter((t) => t.status === '60_DAY');
    const bucket90 = tenants.filter((t) => t.status === '90_PLUS');
    const eviction = tenants.filter((t) => t.status === 'EVICTION');

    return {
      b30: bucket30.reduce((s, t) => s + t.balance, 0),
      b30Count: bucket30.length,
      b60: bucket60.reduce((s, t) => s + t.balance, 0),
      b60Count: bucket60.length,
      b90: bucket90.reduce((s, t) => s + t.balance, 0),
      b90Count: bucket90.length,
      eviction: eviction.reduce((s, t) => s + t.balance, 0),
      evictionCount: eviction.length,
      total: tenants.reduce((s, t) => s + t.balance, 0),
    };
  }, [tenants]);

  // Table columns
  const columns: ColumnDef<DelinquentTenant>[] = React.useMemo(
    () => [
      {
        key: 'tenantName',
        label: 'Tenant',
        sortable: true,
        render: (v, row) => (
          <div>
            <p className="font-medium text-[var(--foreground)]">{String(v)}</p>
            <p className="text-xs text-[var(--muted-foreground)]">
              Unit {row.unitNumber}
            </p>
          </div>
        ),
      },
      {
        key: 'propertyName',
        label: 'Property',
        sortable: true,
        render: (v) => (
          <span className="text-sm text-[var(--muted-foreground)] truncate max-w-[160px] block">
            {String(v)}
          </span>
        ),
      },
      {
        key: 'balance',
        label: 'Balance',
        sortable: true,
        className: 'text-right',
        render: (v) => (
          <span className="font-mono tabular-nums font-semibold text-[#e8504a]">
            {fmtCurrency(Number(v))}
          </span>
        ),
      },
      {
        key: 'daysPastDue',
        label: 'Days Past Due',
        sortable: true,
        className: 'text-right',
        render: (v) => (
          <span className="font-mono tabular-nums text-[var(--foreground)]">
            {Number(v)}d
          </span>
        ),
      },
      {
        key: 'lastPaymentDate',
        label: 'Last Payment',
        sortable: true,
        render: (v) => (
          <span className="text-sm text-[var(--muted-foreground)] tabular-nums">
            {fmtDate(String(v))}
          </span>
        ),
      },
      {
        key: 'lastPaymentAmount',
        label: 'Amt Paid',
        sortable: true,
        className: 'text-right',
        render: (v) => (
          <span className="font-mono tabular-nums text-[var(--muted-foreground)]">
            {fmtCurrency(Number(v))}
          </span>
        ),
      },
      {
        key: 'status',
        label: 'Status',
        sortable: true,
        render: (v) => {
          const status = v as DelinquentTenant['status'];
          const cfg = STATUS_CONFIG[status];
          return (
            <Badge className={cfg.className}>
              {cfg.label}
            </Badge>
          );
        },
      },
    ],
    []
  );

  // Insight
  const evictionCount = tenants.filter((t) => t.status === 'EVICTION').length;
  const highRiskCount = tenants.filter(
    (t) => t.status === '90_PLUS' || t.status === 'EVICTION'
  ).length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      {/* ── Aging Summary Cards ───────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiCard
          title="30-Day Delinquent"
          value={fmtCurrency(aging.b30)}
          subtitle={`${aging.b30Count} ${aging.b30Count === 1 ? 'tenant' : 'tenants'}`}
          icon={Clock}
          variant="warning"
        />
        <KpiCard
          title="60-Day Delinquent"
          value={fmtCurrency(aging.b60)}
          subtitle={`${aging.b60Count} ${aging.b60Count === 1 ? 'tenant' : 'tenants'}`}
          icon={AlertTriangle}
          variant="warning"
        />
        <KpiCard
          title="90+ Day Delinquent"
          value={fmtCurrency(aging.b90)}
          subtitle={`${aging.b90Count} ${aging.b90Count === 1 ? 'tenant' : 'tenants'}`}
          icon={ShieldAlert}
          variant="danger"
        />
        <KpiCard
          title="Total Delinquent"
          value={fmtCurrency(aging.total)}
          subtitle={`${tenants.length} total accounts`}
          icon={DollarSign}
          variant="danger"
        />
      </div>

      {/* ── Eviction Pipeline ─────────────────────────────────────────────────── */}
      {aging.evictionCount > 0 && (
        <Card className="border-[#e8504a]/30 bg-[#e8504a]/5">
          <CardContent className="flex items-center gap-3 py-3">
            <ShieldAlert className="h-5 w-5 shrink-0 text-[#e8504a]" />
            <div>
              <p className="text-sm font-semibold text-[var(--foreground)]">
                {aging.evictionCount}{' '}
                {aging.evictionCount === 1 ? 'account' : 'accounts'} in eviction pipeline
              </p>
              <p className="text-xs text-[var(--muted-foreground)]">
                Outstanding balance: {fmtCurrency(aging.eviction)} — legal action may be required
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── Delinquent Tenant Table ───────────────────────────────────────────── */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold text-[var(--foreground)]">
            Delinquent Tenant Register
          </CardTitle>
          <p className="text-xs text-[var(--muted-foreground)]">
            {tenants.length} accounts • Sortable by balance or days past due
          </p>
        </CardHeader>
        <CardContent className="pt-0 overflow-x-auto">
          <DataTable<DelinquentTenant>
            columns={columns}
            data={tenants}
            searchKey="tenantName"
            pageSize={10}
            emptyMessage="No delinquent tenants found."
          />
        </CardContent>
      </Card>

      {/* ── Insight Card ───────────────────────────────────────────────────────── */}
      <InsightCard
        direction={highRiskCount > 2 ? 'negative' : 'neutral'}
        whatChanged={`${tenants.length} tenants are delinquent with a combined balance of ${fmtCurrency(aging.total)}. ${highRiskCount} accounts are 90+ days past due.`}
        whyItMatters={
          highRiskCount > 2
            ? 'High-risk delinquency (90+ days) erodes NOI and increases legal exposure. These accounts typically have low collection probability without immediate action.'
            : 'Delinquency is within manageable range. Early outreach at the 30-day mark dramatically improves collection rates.'
        }
        suggestedAction={
          evictionCount > 0
            ? {
                label: `Review ${evictionCount} eviction-stage account${evictionCount > 1 ? 's' : ''} with legal counsel`,
              }
            : {
                label: 'Send 30-day collection notices to early-stage accounts',
              }
        }
      />
    </motion.div>
  );
}
