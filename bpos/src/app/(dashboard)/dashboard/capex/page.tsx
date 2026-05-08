'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Wrench, Search, DollarSign, CheckCircle2, Package } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { KpiCard } from '@/components/shared/kpi-card';
import { EmptyState } from '@/components/shared/empty-state';
import { generateCapExProperties, type CapExPropertyRow } from '@/lib/seed-data';

// ── Helpers ─────────────────────────────────────────────────────────────────

function fmtCurrency(n: number): string {
  const abs = Math.abs(n);
  if (abs >= 1_000_000) return `$${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `$${(abs / 1_000).toFixed(0)}K`;
  return `$${abs.toLocaleString()}`;
}

function progressColor(pct: number): string {
  if (pct >= 80) return 'text-[#22c97a]';
  if (pct >= 40) return 'text-[#f5a623]';
  return 'text-[#3d7fff]';
}

// ── Property list item ───────────────────────────────────────────────────────

interface PropertyItemProps {
  row: CapExPropertyRow;
  isSelected: boolean;
  onClick: () => void;
}

function PropertyItem({ row, isSelected, onClick }: PropertyItemProps) {
  const spentPct = row.totalBudget > 0 ? Math.round((row.totalSpent / row.totalBudget) * 100) : 0;

  return (
    <button
      onClick={onClick}
      className={cn(
        'w-full text-left px-3 py-3 rounded-lg transition-colors border',
        isSelected
          ? 'bg-[var(--primary)]/10 border-[var(--primary)]/30'
          : 'hover:bg-[var(--muted)]/50 border-transparent hover:border-[var(--border)]'
      )}
    >
      <div className="flex items-start justify-between gap-2 mb-1.5">
        <p className="text-xs font-semibold text-[var(--foreground)] leading-tight truncate flex-1">
          {row.propertyName}
        </p>
        <span className={cn('text-[10px] font-mono tabular-nums font-semibold shrink-0', progressColor(row.percentComplete))}>
          {row.percentComplete}% done
        </span>
      </div>

      <p className="text-[10px] text-[var(--muted-foreground)] mb-2">
        {row.city}, {row.state}
      </p>

      {/* Spent bar */}
      <div className="space-y-1">
        <Progress value={spentPct} className="h-1.5" />
        <div className="flex items-center justify-between text-[10px] text-[var(--muted-foreground)]">
          <span className="tabular-nums">{fmtCurrency(row.totalSpent)} spent</span>
          <span className="tabular-nums">{fmtCurrency(row.totalBudget)} budget</span>
        </div>
      </div>
    </button>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function CapExPage() {
  const router = useRouter();
  const [rows] = React.useState<CapExPropertyRow[]>(() => generateCapExProperties());
  const [search, setSearch] = React.useState('');

  const filtered = rows.filter((r) =>
    r.propertyName.toLowerCase().includes(search.toLowerCase()) ||
    r.city.toLowerCase().includes(search.toLowerCase())
  );

  const totalBudget = rows.reduce((s, r) => s + r.totalBudget, 0);
  const totalSpent = rows.reduce((s, r) => s + r.totalSpent, 0);
  const totalProjects = rows.reduce((s, r) => s + r.projectCount, 0);
  const avgComplete =
    rows.length > 0 ? Math.round(rows.reduce((s, r) => s + r.percentComplete, 0) / rows.length) : 0;

  return (
    <div className="flex h-[calc(100vh-57px)] overflow-hidden">
      {/* ── Left sidebar ────────────────────────────────────────────────── */}
      <div className="w-[280px] shrink-0 border-r border-[var(--border)] flex flex-col overflow-hidden">
        <div className="px-3 py-3 border-b border-[var(--border)] shrink-0 space-y-3">
          <div>
            <h2 className="text-sm font-semibold text-[var(--foreground)]">CapEx</h2>
            <p className="text-xs text-[var(--muted-foreground)]">{rows.length} properties</p>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 gap-1.5">
            {[
              { label: 'Total Budget', value: fmtCurrency(totalBudget), color: 'text-[var(--foreground)]' },
              { label: 'Total Spent', value: fmtCurrency(totalSpent), color: 'text-[#3d7fff]' },
              { label: 'Avg Complete', value: `${avgComplete}%`, color: progressColor(avgComplete) },
              { label: 'Projects', value: String(totalProjects), color: 'text-[var(--foreground)]' },
            ].map(({ label, value, color }) => (
              <div key={label} className="rounded-lg bg-[var(--muted)]/50 px-2 py-2">
                <p className={cn('text-sm font-bold tabular-nums font-mono', color)}>{value}</p>
                <p className="text-[10px] text-[var(--muted-foreground)] mt-0.5">{label}</p>
              </div>
            ))}
          </div>

          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--muted-foreground)] pointer-events-none" />
            <Input
              placeholder="Search properties..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 h-8 text-xs"
            />
          </div>
        </div>

        <div className="flex-1 overflow-auto p-2 space-y-1">
          {filtered.length === 0 ? (
            <p className="text-xs text-[var(--muted-foreground)] text-center py-4">No properties found</p>
          ) : (
            filtered.map((row) => (
              <PropertyItem
                key={row.propertyId}
                row={row}
                isSelected={false}
                onClick={() => router.push(`/dashboard/capex/${row.propertyId}`)}
              />
            ))
          )}
        </div>
      </div>

      {/* ── Right area ──────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-auto">
        <div className="p-6 space-y-6">
          {/* Portfolio KPIs */}
          <div>
            <h2 className="text-sm font-semibold text-[var(--foreground)] mb-4">Portfolio Summary</h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <KpiCard title="Total Budget" value={fmtCurrency(totalBudget)} icon={DollarSign} subtitle="All properties" />
              <KpiCard title="Total Spent" value={fmtCurrency(totalSpent)} icon={DollarSign} subtitle="To date" variant="default" />
              <KpiCard
                title="Avg % Complete"
                value={`${avgComplete}%`}
                icon={CheckCircle2}
                variant={avgComplete >= 75 ? 'success' : avgComplete >= 40 ? 'warning' : 'default'}
              />
              <KpiCard title="Total Projects" value={totalProjects} icon={Package} subtitle="Unit turns + exterior" />
            </div>
          </div>

          {/* Empty state nudge */}
          <EmptyState
            icon={Wrench}
            title="Select a property to view CapEx details"
            description="Choose a property from the sidebar to see unit turns, exterior work, photos, and sign-offs."
          />
        </div>
      </div>
    </div>
  );
}
