'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { ArrowUpDown, ArrowUp, ArrowDown, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { PropertyCardData, PropertyStatus } from './property-card';

// ── Types ─────────────────────────────────────────────────────────────────────

type SortKey = 'name' | 'location' | 'type' | 'units' | 'occupancy' | 'noi' | 'value' | 'status';
type SortDir = 'asc' | 'desc';

// ── Helpers ───────────────────────────────────────────────────────────────────

function fmtCurrency(n: number): string {
  const abs = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${sign}$${(abs / 1_000).toFixed(0)}K`;
  return `${sign}$${abs.toLocaleString()}`;
}

const STATUS_LABEL: Record<PropertyStatus, string> = {
  on_track: 'On Track',
  needs_attention: 'Needs Attention',
  critical: 'Critical',
};

const STATUS_DOT: Record<PropertyStatus, string> = {
  on_track: 'bg-[#22c97a]',
  needs_attention: 'bg-[#f5a623]',
  critical: 'bg-[#e8504a]',
};

const STATUS_TEXT: Record<PropertyStatus, string> = {
  on_track: 'text-[#22c97a]',
  needs_attention: 'text-[#f5a623]',
  critical: 'text-[#e8504a]',
};

const TYPE_LABEL: Record<string, string> = {
  multifamily: 'Multifamily',
  commercial: 'Commercial',
  'mixed-use': 'Mixed-Use',
};

const STATUS_SORT_ORDER: Record<PropertyStatus, number> = {
  critical: 0,
  needs_attention: 1,
  on_track: 2,
};

function sortRows(rows: PropertyCardData[], key: SortKey, dir: SortDir): PropertyCardData[] {
  const sorted = [...rows].sort((a, b) => {
    let comparison = 0;
    switch (key) {
      case 'name':
        comparison = a.property.name.localeCompare(b.property.name);
        break;
      case 'location':
        comparison = `${a.property.city}, ${a.property.state}`.localeCompare(
          `${b.property.city}, ${b.property.state}`
        );
        break;
      case 'type':
        comparison = a.property.type.localeCompare(b.property.type);
        break;
      case 'units':
        comparison = a.property.totalUnits - b.property.totalUnits;
        break;
      case 'occupancy':
        comparison = a.occupancyPct - b.occupancyPct;
        break;
      case 'noi':
        comparison = a.monthlyNoi - b.monthlyNoi;
        break;
      case 'value':
        comparison = a.property.currentValue - b.property.currentValue;
        break;
      case 'status':
        comparison = STATUS_SORT_ORDER[a.status] - STATUS_SORT_ORDER[b.status];
        break;
    }
    return dir === 'asc' ? comparison : -comparison;
  });
  return sorted;
}

// ── Sub-components ────────────────────────────────────────────────────────────

interface SortableHeadProps {
  label: string;
  sortKey: SortKey;
  currentKey: SortKey;
  currentDir: SortDir;
  onSort: (key: SortKey) => void;
  className?: string;
}

function SortableHead({ label, sortKey, currentKey, currentDir, onSort, className }: SortableHeadProps) {
  const isActive = currentKey === sortKey;
  return (
    <TableHead
      className={cn('cursor-pointer select-none whitespace-nowrap', className)}
      onClick={() => onSort(sortKey)}
    >
      <div className="flex items-center gap-1">
        {label}
        {isActive ? (
          currentDir === 'asc' ? (
            <ArrowUp className="h-3 w-3 text-[var(--primary)]" />
          ) : (
            <ArrowDown className="h-3 w-3 text-[var(--primary)]" />
          )
        ) : (
          <ArrowUpDown className="h-3 w-3 text-[var(--muted-foreground)] opacity-50" />
        )}
      </div>
    </TableHead>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

interface PropertyListTableProps {
  rows: PropertyCardData[];
}

export function PropertyListTable({ rows }: PropertyListTableProps) {
  const router = useRouter();
  const [sortKey, setSortKey] = React.useState<SortKey>('name');
  const [sortDir, setSortDir] = React.useState<SortDir>('asc');

  function handleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  }

  const sorted = React.useMemo(
    () => sortRows(rows, sortKey, sortDir),
    [rows, sortKey, sortDir]
  );

  if (rows.length === 0) {
    return (
      <div className="rounded-lg border border-[var(--border)] py-16 flex flex-col items-center justify-center text-center">
        <p className="text-sm font-medium text-[var(--foreground)]">No properties found</p>
        <p className="text-xs text-[var(--muted-foreground)] mt-1">
          Try adjusting your search or filter criteria
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-[var(--border)] overflow-hidden overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <SortableHead label="Property Name" sortKey="name" currentKey={sortKey} currentDir={sortDir} onSort={handleSort} className="min-w-[200px]" />
            <SortableHead label="Location" sortKey="location" currentKey={sortKey} currentDir={sortDir} onSort={handleSort} className="min-w-[140px]" />
            <SortableHead label="Type" sortKey="type" currentKey={sortKey} currentDir={sortDir} onSort={handleSort} />
            <SortableHead label="Units" sortKey="units" currentKey={sortKey} currentDir={sortDir} onSort={handleSort} className="text-right" />
            <SortableHead label="Occupancy" sortKey="occupancy" currentKey={sortKey} currentDir={sortDir} onSort={handleSort} className="text-right" />
            <SortableHead label="Monthly NOI" sortKey="noi" currentKey={sortKey} currentDir={sortDir} onSort={handleSort} className="text-right" />
            <SortableHead label="Current Value" sortKey="value" currentKey={sortKey} currentDir={sortDir} onSort={handleSort} className="text-right" />
            <SortableHead label="Status" sortKey="status" currentKey={sortKey} currentDir={sortDir} onSort={handleSort} />
            <TableHead className="w-8" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {sorted.map((row, i) => (
            <TableRow
              key={row.property.id}
              className={cn(
                'cursor-pointer transition-colors',
                i % 2 === 1 && 'bg-[var(--muted)]/20'
              )}
              onClick={() => router.push(`/dashboard/tracking/${row.property.id}`)}
            >
              <TableCell>
                <div>
                  <p className="text-sm font-medium text-[var(--foreground)]">{row.property.name}</p>
                  <p className="text-xs text-[var(--muted-foreground)]">{row.property.address}</p>
                </div>
              </TableCell>
              <TableCell className="text-sm text-[var(--muted-foreground)]">
                {row.property.city}, {row.property.state}
              </TableCell>
              <TableCell>
                <span className="text-xs text-[var(--muted-foreground)]">
                  {TYPE_LABEL[row.property.type] ?? row.property.type}
                </span>
              </TableCell>
              <TableCell className="text-right tabular-nums font-mono text-sm">
                {row.property.totalUnits}
              </TableCell>
              <TableCell className="text-right">
                <span
                  className={cn(
                    'tabular-nums font-mono text-sm',
                    row.occupancyPct >= 90
                      ? 'text-[#22c97a]'
                      : row.occupancyPct >= 80
                      ? 'text-[#f5a623]'
                      : 'text-[#e8504a]'
                  )}
                >
                  {row.occupancyPct.toFixed(1)}%
                </span>
              </TableCell>
              <TableCell className="text-right tabular-nums font-mono text-sm">
                {fmtCurrency(row.monthlyNoi)}
              </TableCell>
              <TableCell className="text-right tabular-nums font-mono text-sm">
                {fmtCurrency(row.property.currentValue)}
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-1.5">
                  <span className={cn('h-1.5 w-1.5 rounded-full shrink-0', STATUS_DOT[row.status])} />
                  <span className={cn('text-xs font-medium whitespace-nowrap', STATUS_TEXT[row.status])}>
                    {STATUS_LABEL[row.status]}
                  </span>
                </div>
              </TableCell>
              <TableCell>
                <ChevronRight className="h-4 w-4 text-[var(--muted-foreground)]" />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
