'use client';

import * as React from 'react';
import { Search, Building2, MapPin } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { StatusBadge } from '@/components/shared/status-badge';
import { EmptyState } from '@/components/shared/empty-state';
import type { Deal, DealOutcome } from '@/lib/seed-data';

// ── Types ──────────────────────────────────────────────────────────────────────

export interface DealListItem extends Deal {
  outcome?: DealOutcome;
  name?: string;
}

export interface DealListProps {
  deals: DealListItem[];
  selectedId: number | null;
  onSelect: (id: number) => void;
  phase: string;
  searchQuery: string;
  onSearch: (q: string) => void;
  filterOutcome?: DealOutcome | 'ALL';
  onFilterOutcome?: (f: DealOutcome | 'ALL') => void;
  className?: string;
}

// ── Helpers ────────────────────────────────────────────────────────────────────

function fmtPrice(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(0)}K`;
  return `$${n.toLocaleString()}`;
}

const FILTER_OPTIONS: Array<{ label: string; value: DealOutcome | 'ALL' }> = [
  { label: 'All', value: 'ALL' },
  { label: 'In Progress', value: 'IN_PROGRESS' },
  { label: 'Pass', value: 'PASS' },
  { label: 'Review', value: 'REVIEW' },
  { label: 'Fail', value: 'FAIL' },
];

// ── Component ──────────────────────────────────────────────────────────────────

export function DealList({
  deals,
  selectedId,
  onSelect,
  phase,
  searchQuery,
  onSearch,
  filterOutcome = 'ALL',
  onFilterOutcome,
  className,
}: DealListProps) {
  const filtered = deals.filter((d) => {
    const matchesSearch =
      searchQuery.trim() === '' ||
      d.propertyAddress.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.city.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (d.name ?? '').toLowerCase().includes(searchQuery.toLowerCase());

    const matchesOutcome =
      filterOutcome === 'ALL' || d.outcome === filterOutcome;

    return matchesSearch && matchesOutcome;
  });

  return (
    <div className={cn('flex h-full flex-col', className)}>
      {/* Search */}
      <div className="shrink-0 space-y-2 px-3 py-3 border-b border-[var(--border)]">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--muted-foreground)] pointer-events-none" />
          <Input
            placeholder="Search deals..."
            value={searchQuery}
            onChange={(e) => onSearch(e.target.value)}
            className="pl-8 h-8 text-sm bg-[var(--muted)]"
          />
        </div>

        {/* Outcome filters */}
        {onFilterOutcome && (
          <div className="flex flex-wrap gap-1">
            {FILTER_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => onFilterOutcome(opt.value)}
                className={cn(
                  'rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors',
                  filterOutcome === opt.value
                    ? 'bg-[#3d7fff]/20 text-[#3d7fff]'
                    : 'text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]'
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Deal cards */}
      <div className="flex-1 overflow-y-auto">
        {filtered.length === 0 ? (
          <EmptyState
            icon={Building2}
            title={`No ${phase.toLowerCase()} deals`}
            description={
              searchQuery
                ? 'Try adjusting your search.'
                : `No deals are currently in ${phase}.`
            }
            className="py-10"
          />
        ) : (
          <ul className="py-2 space-y-0.5 px-2">
            {filtered.map((deal) => (
              <li key={deal.id}>
                <button
                  onClick={() => onSelect(deal.id)}
                  className={cn(
                    'w-full rounded-lg px-3 py-2.5 text-left transition-colors',
                    selectedId === deal.id
                      ? 'bg-[#3d7fff]/15 border border-[#3d7fff]/30'
                      : 'hover:bg-[var(--muted)] border border-transparent'
                  )}
                >
                  {/* Address */}
                  <p className="text-sm font-medium text-[var(--foreground)] truncate leading-tight">
                    {deal.name ?? deal.propertyAddress}
                  </p>

                  {/* Location */}
                  <div className="mt-0.5 flex items-center gap-1 text-xs text-[var(--muted-foreground)]">
                    <MapPin className="h-3 w-3 shrink-0" />
                    <span className="truncate">
                      {deal.city}, {deal.state}
                    </span>
                  </div>

                  {/* Footer row */}
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs text-[var(--muted-foreground)]">
                      <span className="tabular-nums font-mono">
                        {fmtPrice(deal.askingPrice)}
                      </span>
                      <span className="text-[var(--border)]">·</span>
                      <span>{deal.units}u</span>
                    </div>
                    {deal.outcome && (
                      <StatusBadge status={deal.outcome} className="text-[10px] px-1.5 py-0" />
                    )}
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Count footer */}
      <div className="shrink-0 px-3 py-2 border-t border-[var(--border)]">
        <p className="text-xs text-[var(--muted-foreground)]">
          {filtered.length} {filtered.length === 1 ? 'deal' : 'deals'}
          {searchQuery && ` matching "${searchQuery}"`}
        </p>
      </div>
    </div>
  );
}
