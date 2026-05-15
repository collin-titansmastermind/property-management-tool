'use client';

import * as React from 'react';
import { AlertCircle, AlertTriangle, Info, Clock } from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Sparkline } from '@/components/charts/sparkline';
import {
  generateFinancialSnapshots,
  generateOccupancySnapshots,
  generateAlerts,
  type Alert,
  type FinancialSnapshot,
  type OccupancySnapshot,
} from '@/lib/seed-data';

// ── Types ─────────────────────────────────────────────────────────────────────

interface OverviewTabProps {
  propertyId: number;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function fmtCurrency(n: number): string {
  const abs = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${sign}$${(abs / 1_000).toFixed(0)}K`;
  return `${sign}$${abs.toLocaleString()}`;
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function formatAlertType(type: Alert['type']): string {
  return type.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
}

// ── Alert severity config ─────────────────────────────────────────────────────

const SEVERITY_CONFIG = {
  HIGH: {
    icon: AlertCircle,
    color: 'text-[#e8504a]',
    bg: 'bg-[#e8504a]/8',
    border: 'border-[#e8504a]/20',
    badge: 'destructive' as const,
  },
  MEDIUM: {
    icon: AlertTriangle,
    color: 'text-[#f5a623]',
    bg: 'bg-[#f5a623]/8',
    border: 'border-[#f5a623]/20',
    badge: 'warning' as const,
  },
  LOW: {
    icon: Info,
    color: 'text-[#3d7fff]',
    bg: 'bg-[#3d7fff]/8',
    border: 'border-[#3d7fff]/20',
    badge: 'info' as const,
  },
} as const;

// ── Occupancy ring ────────────────────────────────────────────────────────────

function OccupancyRing({ pct }: { pct: number }) {
  const r = 32;
  const circ = 2 * Math.PI * r;
  const fill = (pct / 100) * circ;
  const color = pct >= 90 ? '#22c97a' : pct >= 80 ? '#f5a623' : '#e8504a';

  return (
    <div className="flex items-center gap-4">
      <svg width={80} height={80} viewBox="0 0 80 80" aria-hidden="true">
        <circle
          cx={40}
          cy={40}
          r={r}
          fill="none"
          stroke="var(--border)"
          strokeWidth={8}
        />
        <circle
          cx={40}
          cy={40}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={8}
          strokeDasharray={`${fill} ${circ - fill}`}
          strokeLinecap="round"
          transform="rotate(-90 40 40)"
        />
        <text
          x={40}
          y={40}
          dominantBaseline="middle"
          textAnchor="middle"
          fontSize={13}
          fontWeight={700}
          fontFamily="var(--font-mono, monospace)"
          fill={color}
        >
          {pct.toFixed(0)}%
        </text>
      </svg>
    </div>
  );
}

// ── Metric card ───────────────────────────────────────────────────────────────

interface MetricCardProps {
  title: string;
  value: string;
  subtitle?: string;
  children?: React.ReactNode;
  index: number;
}

function MetricCard({ title, value, subtitle, children, index }: MetricCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.06 }}
    >
      <Card className="h-full">
        <CardContent className="p-5">
          <p className="text-xs font-medium text-[var(--muted-foreground)] uppercase tracking-wider mb-3">
            {title}
          </p>
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="font-mono text-2xl font-semibold text-[var(--foreground)] leading-none tabular-nums">
                {value}
              </p>
              {subtitle && (
                <p className="text-xs text-[var(--muted-foreground)] mt-1.5">{subtitle}</p>
              )}
            </div>
            {children}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export function OverviewTab({ propertyId }: OverviewTabProps) {
  const snapshots = React.useMemo(
    () => generateFinancialSnapshots(propertyId, 12),
    [propertyId]
  );

  const occupancySnaps = React.useMemo(
    () => generateOccupancySnapshots(propertyId, 12),
    [propertyId]
  );

  const allAlerts = React.useMemo(() => generateAlerts(), []);
  const propertyAlerts = allAlerts.filter((a) => a.propertyId === propertyId);

  // Compute metrics from most recent snapshot
  const latest: FinancialSnapshot | undefined = snapshots[snapshots.length - 1];
  const latestOcc: OccupancySnapshot | undefined = occupancySnaps[occupancySnaps.length - 1];

  const monthlyNoi = latest?.noi ?? 0;
  const monthlyIncome = latest?.totalIncome ?? 0;
  const monthlyExpenses = latest?.totalExpenses ?? 0;
  const expenseRatio = monthlyIncome > 0 ? (monthlyExpenses / monthlyIncome) * 100 : 0;
  const occupancyPct = latestOcc?.occupancyRate ?? 0;

  // Sparkline data
  const noiSparkline = snapshots.map((s) => s.noi);

  // Lease expiration totals (sum of latest month)
  const leasesExpiring30 = latestOcc?.leasesExpiring30 ?? 0;
  const leasesExpiring60 = latestOcc?.leasesExpiring60 ?? 0;
  const leasesExpiring90 = latestOcc?.leasesExpiring90 ?? 0;

  return (
    <div className="space-y-6">
      {/* 2x2 metric grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <MetricCard
          title="Monthly NOI"
          value={fmtCurrency(monthlyNoi)}
          subtitle="12-month trend"
          index={0}
        >
          <Sparkline
            data={noiSparkline}
            width={80}
            height={36}
            color={monthlyNoi >= 0 ? '#22c97a' : '#e8504a'}
            strokeWidth={1.5}
          />
        </MetricCard>

        <MetricCard
          title="Occupancy Rate"
          value={`${occupancyPct.toFixed(1)}%`}
          subtitle={`${latestOcc?.occupiedUnits ?? 0} of ${latestOcc?.totalUnits ?? 0} units occupied`}
          index={1}
        >
          <OccupancyRing pct={occupancyPct} />
        </MetricCard>

        <MetricCard
          title="Total Revenue MTD"
          value={fmtCurrency(monthlyIncome)}
          subtitle="Gross + other income"
          index={2}
        />

        <MetricCard
          title="Expense Ratio"
          value={`${expenseRatio.toFixed(1)}%`}
          subtitle="Expenses as % of income"
          index={3}
        >
          <div
            className={cn(
              'text-xs font-semibold',
              expenseRatio < 45 ? 'text-[#22c97a]' : expenseRatio < 55 ? 'text-[#f5a623]' : 'text-[#e8504a]'
            )}
          >
            {expenseRatio < 45 ? 'Healthy' : expenseRatio < 55 ? 'Watch' : 'High'}
          </div>
        </MetricCard>
      </div>

      {/* Lease expirations */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-[var(--muted-foreground)]" />
            <CardTitle className="text-sm">Lease Expirations</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="pb-5">
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: '30 Days', value: leasesExpiring30, color: 'text-[#e8504a]', bg: 'bg-[#e8504a]/8' },
              { label: '60 Days', value: leasesExpiring60, color: 'text-[#f5a623]', bg: 'bg-[#f5a623]/8' },
              { label: '90 Days', value: leasesExpiring90, color: 'text-[#3d7fff]', bg: 'bg-[#3d7fff]/8' },
            ].map(({ label, value, color, bg }) => (
              <div
                key={label}
                className={cn('rounded-lg p-4 text-center', bg)}
              >
                <p className={cn('font-mono text-2xl font-bold tabular-nums', color)}>
                  {value}
                </p>
                <p className="text-xs text-[var(--muted-foreground)] mt-1">
                  Expiring in {label}
                </p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Recent alerts */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm">Recent Alerts</CardTitle>
            {propertyAlerts.length > 0 && (
              <Badge variant="destructive" className="text-xs">
                {propertyAlerts.filter((a) => a.severity === 'HIGH').length > 0
                  ? `${propertyAlerts.filter((a) => a.severity === 'HIGH').length} High`
                  : `${propertyAlerts.length} Active`}
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="pb-5">
          {propertyAlerts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <div className="rounded-full bg-[var(--muted)] p-3 mb-3">
                <AlertTriangle className="h-5 w-5 text-[var(--muted-foreground)]" />
              </div>
              <p className="text-sm font-medium text-[var(--foreground)]">No active alerts</p>
              <p className="text-xs text-[var(--muted-foreground)] mt-1">
                This property is operating without issues
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {propertyAlerts.map((alert) => {
                const config = SEVERITY_CONFIG[alert.severity];
                const Icon = config.icon;
                return (
                  <div
                    key={alert.id}
                    className={cn(
                      'rounded-lg border p-3 flex items-start gap-3',
                      config.bg,
                      config.border
                    )}
                  >
                    <Icon className={cn('h-4 w-4 mt-0.5 shrink-0', config.color)} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2 mb-0.5">
                        <p className="text-xs font-semibold text-[var(--foreground)]">
                          {formatAlertType(alert.type)}
                        </p>
                        <span className="text-[10px] text-[var(--muted-foreground)] shrink-0">
                          {timeAgo(alert.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--foreground)] leading-relaxed">
                        {alert.message}
                      </p>
                    </div>
                    <Badge variant={config.badge} className="text-[10px] px-1.5 py-0 shrink-0">
                      {alert.severity}
                    </Badge>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
