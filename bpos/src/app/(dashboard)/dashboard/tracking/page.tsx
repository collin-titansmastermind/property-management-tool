'use client';

import * as React from 'react';
import { Plus, Search, LayoutGrid, List, SlidersHorizontal } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { PropertyCard, type PropertyCardData, type PropertyStatus } from '@/components/portfolio/property-card';
import { PropertyListTable } from '@/components/portfolio/property-list-table';
import {
  generateProperties,
  generateFinancialSnapshots,
  generateOccupancySnapshots,
  generateAlerts,
  type Property,
} from '@/lib/seed-data';
import { derivePropertyStatus } from '@/lib/format';

// ── Types ─────────────────────────────────────────────────────────────────────

type ViewMode = 'cards' | 'table';
type TypeFilter = 'all' | Property['type'];

function buildCardData(properties: Property[]): PropertyCardData[] {
  const allAlerts = generateAlerts();

  return properties.map((property) => {
    const snapshots = generateFinancialSnapshots(property.id, 12);
    const occSnaps = generateOccupancySnapshots(property.id, 12);

    const latest = snapshots[snapshots.length - 1];
    const latestOcc = occSnaps[occSnaps.length - 1];

    const monthlyNoi = latest?.noi ?? 0;
    const occupancyPct = latestOcc?.occupancyRate ?? 0;

    const propertyAlerts = allAlerts.filter((a) => a.propertyId === property.id);
    const hasHighAlert = propertyAlerts.some((a) => a.severity === 'HIGH');
    const status = derivePropertyStatus(occupancyPct, hasHighAlert);

    // Use a deterministic "last updated" time based on property id
    const lastUpdated = new Date(
      Date.now() - ((property.id * 3600000 * 7) % (7 * 24 * 3600000))
    ).toISOString();

    return { property, occupancyPct, monthlyNoi, status, lastUpdated };
  });
}

function filterData(
  data: PropertyCardData[],
  search: string,
  typeFilter: TypeFilter
): PropertyCardData[] {
  const q = search.toLowerCase().trim();
  return data.filter((d) => {
    const matchesSearch =
      !q ||
      d.property.name.toLowerCase().includes(q) ||
      d.property.address.toLowerCase().includes(q) ||
      d.property.city.toLowerCase().includes(q) ||
      d.property.state.toLowerCase().includes(q);

    const matchesType = typeFilter === 'all' || d.property.type === typeFilter;

    return matchesSearch && matchesType;
  });
}

// ── View toggle ───────────────────────────────────────────────────────────────

interface ViewToggleProps {
  view: ViewMode;
  onChange: (v: ViewMode) => void;
}

function ViewToggle({ view, onChange }: ViewToggleProps) {
  return (
    <div className="flex items-center rounded-lg border border-[var(--border)] bg-[var(--muted)] p-1 gap-1">
      {(['cards', 'table'] as ViewMode[]).map((v) => (
        <button
          key={v}
          onClick={() => onChange(v)}
          className={cn(
            'flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-all',
            view === v
              ? 'bg-[var(--card)] text-[var(--foreground)] shadow-sm'
              : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
          )}
          aria-pressed={view === v}
          aria-label={`${v} view`}
        >
          {v === 'cards' ? <LayoutGrid className="h-3.5 w-3.5" /> : <List className="h-3.5 w-3.5" />}
          {v === 'cards' ? 'Cards' : 'Table'}
        </button>
      ))}
    </div>
  );
}

// ── Portfolio summary strip ───────────────────────────────────────────────────

function PortfolioSummary({ data }: { data: PropertyCardData[] }) {
  const totalUnits = data.reduce((s, d) => s + d.property.totalUnits, 0);
  const avgOccupancy = data.length > 0
    ? data.reduce((s, d) => s + d.occupancyPct, 0) / data.length
    : 0;
  const totalNoi = data.reduce((s, d) => s + d.monthlyNoi, 0);
  const totalValue = data.reduce((s, d) => s + d.property.currentValue, 0);

  function fmt(n: number): string {
    if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
    if (n >= 1_000) return `$${(n / 1_000).toFixed(0)}K`;
    return `$${n.toLocaleString()}`;
  }

  const pills = [
    { label: 'Properties', value: String(data.length) },
    { label: 'Total Units', value: String(totalUnits) },
    { label: 'Avg Occupancy', value: `${avgOccupancy.toFixed(1)}%` },
    { label: 'Portfolio NOI', value: fmt(totalNoi) },
    { label: 'Total Value', value: fmt(totalValue) },
  ];

  return (
    <div className="flex items-center gap-4 flex-wrap">
      {pills.map(({ label, value }) => (
        <div key={label} className="flex items-center gap-2">
          <span className="text-xs text-[var(--muted-foreground)]">{label}</span>
          <span className="font-mono text-sm font-semibold text-[var(--foreground)] tabular-nums">
            {value}
          </span>
        </div>
      ))}
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function PortfolioPage() {
  const [viewMode, setViewMode] = React.useState<ViewMode>('cards');
  const [search, setSearch] = React.useState('');
  const [typeFilter, setTypeFilter] = React.useState<TypeFilter>('all');

  const allData = React.useMemo(() => {
    const properties = generateProperties(6);
    return buildCardData(properties);
  }, []);

  const filtered = React.useMemo(
    () => filterData(allData, search, typeFilter),
    [allData, search, typeFilter]
  );

  const hasFilters = search.trim() !== '' || typeFilter !== 'all';

  return (
    <div className="flex-1 overflow-auto">
      <div className="p-6 space-y-6 max-w-[1400px] mx-auto">
        {/* Page header */}
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="font-display text-xl font-semibold text-[var(--foreground)]">
              Portfolio
            </h1>
            <p className="text-sm text-[var(--muted-foreground)] mt-0.5">
              All properties and performance at a glance
            </p>
          </div>
          <div className="flex items-center gap-2">
            <ViewToggle view={viewMode} onChange={setViewMode} />
            <Button variant="secondary" size="sm" className="gap-1.5">
              <Plus className="h-3.5 w-3.5" />
              Add Property
            </Button>
          </div>
        </div>

        {/* Summary strip */}
        <PortfolioSummary data={allData} />

        {/* Search + filter row */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--muted-foreground)]" />
            <Input
              placeholder="Search by name or address..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-9 text-sm"
            />
          </div>

          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--muted-foreground)]" />
            <Select
              value={typeFilter}
              onValueChange={(v) => setTypeFilter(v as TypeFilter)}
            >
              <SelectTrigger className="h-9 w-[160px] text-sm">
                <SelectValue placeholder="Property Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="multifamily">Multifamily</SelectItem>
                <SelectItem value="commercial">Commercial</SelectItem>
                <SelectItem value="mixed-use">Mixed-Use</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {hasFilters && (
            <button
              onClick={() => { setSearch(''); setTypeFilter('all'); }}
              className="text-xs text-[var(--muted-foreground)] hover:text-[var(--foreground)] underline underline-offset-2 transition-colors"
            >
              Clear filters
            </button>
          )}
        </div>

        {/* Results count when filtered */}
        {hasFilters && (
          <p className="text-xs text-[var(--muted-foreground)] -mt-2">
            Showing {filtered.length} of {allData.length} properties
          </p>
        )}

        {/* Content area */}
        {viewMode === 'cards' ? (
          filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <p className="text-sm font-medium text-[var(--foreground)]">No properties found</p>
              <p className="text-xs text-[var(--muted-foreground)] mt-1">
                Try adjusting your search or filter criteria
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
              {filtered.map((data, i) => (
                <PropertyCard key={data.property.id} data={data} index={i} />
              ))}
            </div>
          )
        ) : (
          <PropertyListTable rows={filtered} />
        )}
      </div>
    </div>
  );
}
