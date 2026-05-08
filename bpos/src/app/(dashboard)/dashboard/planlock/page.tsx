'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Lock, Search } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { StatusBadge } from '@/components/shared/status-badge';
import { EmptyState } from '@/components/shared/empty-state';
import {
  generatePlanLockProperties,
  type PlanLockPropertyRow,
  type PlanLockState,
} from '@/lib/seed-data';

// ── Helpers ─────────────────────────────────────────────────────────────────

const STATE_COLORS: Record<PlanLockState, string> = {
  DRAFT: 'text-[var(--muted-foreground)]',
  PENDING: 'text-[#f5a623]',
  LOCKED: 'text-[#22c97a]',
  AMENDED: 'text-[#9b7aff]',
};

function formatDate(iso: string | null): string {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  } catch {
    return iso;
  }
}

// ── Property list item ───────────────────────────────────────────────────────

interface PropertyItemProps {
  row: PlanLockPropertyRow;
  isSelected: boolean;
  onClick: () => void;
}

function PropertyItem({ row, isSelected, onClick }: PropertyItemProps) {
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
        <span className={cn('text-[10px] font-semibold shrink-0', STATE_COLORS[row.planState])}>
          {row.planState}
        </span>
      </div>

      <p className="text-[10px] text-[var(--muted-foreground)] mb-1.5">
        {row.city}, {row.state}
      </p>

      {row.planState !== 'DRAFT' && (
        <div className="flex items-center justify-between text-[10px] text-[var(--muted-foreground)]">
          <span>
            {row.approvalCount}/{row.totalApprovals} approvals
          </span>
          {row.lockedAt && (
            <span>Locked {formatDate(row.lockedAt)}</span>
          )}
        </div>
      )}
    </button>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function PlanLockPage() {
  const router = useRouter();
  const [rows] = React.useState<PlanLockPropertyRow[]>(() => generatePlanLockProperties());
  const [search, setSearch] = React.useState('');

  const filtered = rows.filter((r) =>
    r.propertyName.toLowerCase().includes(search.toLowerCase()) ||
    r.city.toLowerCase().includes(search.toLowerCase())
  );

  const lockedCount = rows.filter((r) => r.planState === 'LOCKED').length;
  const pendingCount = rows.filter((r) => r.planState === 'PENDING').length;
  const draftCount = rows.filter((r) => r.planState === 'DRAFT').length;
  const amendedCount = rows.filter((r) => r.planState === 'AMENDED').length;
  const lockedPct = rows.length > 0 ? Math.round((lockedCount / rows.length) * 100) : 0;

  return (
    <div className="flex h-[calc(100vh-57px)] overflow-hidden">
      {/* ── Left sidebar ────────────────────────────────────────────────── */}
      <div className="w-[280px] shrink-0 border-r border-[var(--border)] flex flex-col overflow-hidden">
        <div className="px-3 py-3 border-b border-[var(--border)] shrink-0 space-y-3">
          <div>
            <h2 className="text-sm font-semibold text-[var(--foreground)]">Plan Lock</h2>
            <p className="text-xs text-[var(--muted-foreground)]">{rows.length} properties</p>
          </div>

          {/* Stats grid */}
          <div className="grid grid-cols-2 gap-1.5">
            {[
              { label: 'Locked', count: lockedCount, color: 'text-[#22c97a]', sub: `${lockedPct}%` },
              { label: 'Pending', count: pendingCount, color: 'text-[#f5a623]', sub: 'approval' },
              { label: 'Draft', count: draftCount, color: 'text-[var(--muted-foreground)]', sub: 'not submitted' },
              { label: 'Amended', count: amendedCount, color: 'text-[#9b7aff]', sub: 'in review' },
            ].map(({ label, count, color, sub }) => (
              <div key={label} className="rounded-lg bg-[var(--muted)]/50 px-2 py-2">
                <p className={cn('text-sm font-bold tabular-nums font-mono', color)}>{count}</p>
                <p className="text-[10px] text-[var(--foreground)] font-medium">{label}</p>
                <p className="text-[10px] text-[var(--muted-foreground)]">{sub}</p>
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
                onClick={() => router.push(`/dashboard/planlock/${row.propertyId}`)}
              />
            ))
          )}
        </div>
      </div>

      {/* ── Right area ──────────────────────────────────────────────────── */}
      <div className="flex-1 flex items-center justify-center overflow-auto">
        <EmptyState
          icon={Lock}
          title="Select a property to manage its plan lock"
          description="Choose a property to review gates, manage approvals, view the locked budget, and handle amendment requests."
        />
      </div>
    </div>
  );
}
