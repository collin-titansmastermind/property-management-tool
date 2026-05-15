'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import type { Deal } from '@/lib/seed-data';
import { fmtCurrency, daysAgo } from '@/lib/format';
import { getPhaseColor, getPhaseLabel } from '@/lib/deal-phases';

// ── Phase badge ────────────────────────────────────────────────────────────────

function PhaseBadge({ status }: { status: string }) {
  const color = getPhaseColor(status);
  // Derive a 13%-opacity background from the hex color for the badge fill
  const bg = `${color}22`;
  return (
    <span
      className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold"
      style={{ backgroundColor: bg, color }}
    >
      {getPhaseLabel(status)}
    </span>
  );
}

// ── Sortable column types ──────────────────────────────────────────────────────

type SortKey = 'propertyAddress' | 'city' | 'type' | 'units' | 'askingPrice' | 'status' | 'assignedTo' | 'days';
type SortDir = 'asc' | 'desc';

interface Column {
  key: SortKey;
  label: string;
  align?: 'left' | 'right';
}

const COLUMNS: Column[] = [
  { key: 'propertyAddress', label: 'Property' },
  { key: 'city',            label: 'Location' },
  { key: 'type',            label: 'Type' },
  { key: 'units',           label: 'Units',        align: 'right' },
  { key: 'askingPrice',     label: 'Asking Price', align: 'right' },
  { key: 'status',          label: 'Phase' },
  { key: 'assignedTo',      label: 'Assignee' },
  { key: 'days',            label: 'Days in Phase', align: 'right' },
];

// ── Component ──────────────────────────────────────────────────────────────────

export interface DealListTableProps {
  deals: Deal[];
}

export function DealListTable({ deals }: DealListTableProps) {
  const router = useRouter();
  const [sortKey, setSortKey] = React.useState<SortKey>('propertyAddress');
  const [sortDir, setSortDir] = React.useState<SortDir>('asc');

  function handleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  }

  const sorted = React.useMemo(() => {
    return [...deals].sort((a, b) => {
      let aVal: string | number;
      let bVal: string | number;

      if (sortKey === 'days') {
        aVal = daysAgo(a.updatedAt);
        bVal = daysAgo(b.updatedAt);
      } else {
        aVal = a[sortKey as keyof Deal] as string | number;
        bVal = b[sortKey as keyof Deal] as string | number;
      }

      if (typeof aVal === 'string' && typeof bVal === 'string') {
        return sortDir === 'asc'
          ? aVal.localeCompare(bVal)
          : bVal.localeCompare(aVal);
      }
      return sortDir === 'asc'
        ? (aVal as number) - (bVal as number)
        : (bVal as number) - (aVal as number);
    });
  }, [deals, sortKey, sortDir]);

  function SortIcon({ col }: { col: Column }) {
    if (sortKey !== col.key) return <ArrowUpDown className="h-3 w-3 opacity-30" />;
    return sortDir === 'asc'
      ? <ArrowUp className="h-3 w-3 opacity-80" />
      : <ArrowDown className="h-3 w-3 opacity-80" />;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm border-collapse">
        <thead>
          <tr className="border-b border-[var(--border)]">
            {COLUMNS.map((col) => (
              <th
                key={col.key}
                onClick={() => handleSort(col.key)}
                className={cn(
                  'px-4 py-3 text-xs font-semibold uppercase tracking-wider',
                  'text-[var(--muted-foreground)] cursor-pointer select-none',
                  'hover:text-[var(--foreground)] transition-colors whitespace-nowrap',
                  col.align === 'right' ? 'text-right' : 'text-left'
                )}
              >
                <span className="inline-flex items-center gap-1">
                  {col.label}
                  <SortIcon col={col} />
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.map((deal, i) => {
            const days = daysAgo(deal.updatedAt);
            const isArchived = deal.status === 'CLOSED' || deal.status === 'DEAD';
            return (
              <motion.tr
                key={deal.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.15, delay: i * 0.02 }}
                onClick={() => router.push(`/dashboard/screening/${deal.id}`)}
                className={cn(
                  'border-b border-[var(--border)]/60 cursor-pointer transition-colors',
                  i % 2 === 0
                    ? 'bg-[var(--card)]'
                    : 'bg-[var(--muted)]/30',
                  'hover:bg-[var(--primary)]/5',
                  isArchived && 'opacity-60'
                )}
              >
                {/* Property address */}
                <td className="px-4 py-3 font-medium text-[var(--foreground)] max-w-[200px] truncate">
                  {deal.propertyAddress}
                </td>

                {/* Location */}
                <td className="px-4 py-3 text-[var(--muted-foreground)] whitespace-nowrap">
                  {deal.city}, {deal.state}
                </td>

                {/* Type */}
                <td className="px-4 py-3 text-[var(--muted-foreground)]">
                  {deal.type}
                </td>

                {/* Units */}
                <td className="px-4 py-3 text-right font-mono tabular-nums text-[var(--foreground)]">
                  {deal.units}
                </td>

                {/* Asking price */}
                <td className="px-4 py-3 text-right font-mono tabular-nums text-[var(--foreground)] font-medium">
                  {fmtCurrency(deal.askingPrice)}
                </td>

                {/* Phase badge */}
                <td className="px-4 py-3">
                  <PhaseBadge status={deal.status} />
                </td>

                {/* Assignee */}
                <td className="px-4 py-3 text-[var(--muted-foreground)] whitespace-nowrap">
                  {deal.assignedTo}
                </td>

                {/* Days */}
                <td className="px-4 py-3 text-right font-mono tabular-nums text-[var(--muted-foreground)]">
                  {days}d
                </td>
              </motion.tr>
            );
          })}

          {sorted.length === 0 && (
            <tr>
              <td
                colSpan={COLUMNS.length}
                className="px-4 py-12 text-center text-sm text-[var(--muted-foreground)] italic"
              >
                No deals to display
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
