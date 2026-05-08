'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DealList, type DealListItem } from '@/components/modules/screening/deal-list';
import { NewDealDialog, type NewDealFormValues } from '@/components/modules/screening/new-deal-dialog';
import { EmptyState } from '@/components/shared/empty-state';
import { generateDeals, generateProperties, type DealOutcome } from '@/lib/seed-data';
import { Building2 } from 'lucide-react';

// ── Seed data ──────────────────────────────────────────────────────────────────

const OUTCOME_MAP: Record<number, DealOutcome> = {
  1: 'IN_PROGRESS',
  2: 'PASS',
  3: 'REVIEW',
  4: 'FAIL',
  5: 'IN_PROGRESS',
  6: 'PASS',
  7: 'REVIEW',
  8: 'IN_PROGRESS',
  9: 'FAIL',
  10: 'PASS',
};

function getScreeningDeals(): DealListItem[] {
  const all = generateDeals([1, 2, 3, 4, 5, 6]);
  return all
    .filter((d) => d.status === 'SCREENING')
    .map((d) => ({ ...d, outcome: OUTCOME_MAP[d.id] ?? 'IN_PROGRESS' }));
}

// ── Page ───────────────────────────────────────────────────────────────────────

export default function ScreeningPage() {
  const router = useRouter();
  const properties = React.useMemo(() => generateProperties(), []);
  const [deals, setDeals] = React.useState<DealListItem[]>(() => getScreeningDeals());
  const [search, setSearch] = React.useState('');
  const [filterOutcome, setFilterOutcome] = React.useState<DealOutcome | 'ALL'>('ALL');
  const [showNewDeal, setShowNewDeal] = React.useState(false);

  function handleNewDeal(values: NewDealFormValues) {
    const newDeal: DealListItem = {
      id: Date.now(),
      propertyAddress: values.propertyAddress,
      city: values.city,
      state: values.state,
      type: values.type,
      units: values.units,
      askingPrice: values.askingPrice,
      status: 'SCREENING',
      assignedTo: 'Collin S.',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      name: values.name,
      outcome: 'IN_PROGRESS',
    };
    setDeals((prev) => [newDeal, ...prev]);
    setShowNewDeal(false);
    router.push(`/dashboard/screening/${newDeal.id}`);
  }

  return (
    <div className="flex h-[calc(100vh-57px)] overflow-hidden">
      {/* ── Left panel — deal list ─────────────────────────────────────────── */}
      <div className="w-[280px] shrink-0 border-r border-[var(--border)] flex flex-col overflow-hidden">
        {/* Panel header */}
        <div className="flex items-center justify-between px-3 py-3 border-b border-[var(--border)] shrink-0">
          <div>
            <h2 className="text-sm font-semibold text-[var(--foreground)]">Screening</h2>
            <p className="text-xs text-[var(--muted-foreground)]">{deals.length} deals</p>
          </div>
          <Button size="sm" onClick={() => setShowNewDeal(true)} className="h-7 px-2 text-xs gap-1">
            <Plus className="h-3.5 w-3.5" />
            New
          </Button>
        </div>

        <DealList
          deals={deals}
          selectedId={null}
          onSelect={(id) => router.push(`/dashboard/screening/${id}`)}
          phase="Screening"
          searchQuery={search}
          onSearch={setSearch}
          filterOutcome={filterOutcome}
          onFilterOutcome={setFilterOutcome}
          className="flex-1 overflow-hidden"
        />
      </div>

      {/* ── Right panel — empty state ──────────────────────────────────────── */}
      <div className="flex-1 overflow-auto flex items-center justify-center">
        <EmptyState
          icon={Building2}
          title="Select a deal to review"
          description="Choose a deal from the list on the left to view its screening criteria, notes, and documents."
          action={{
            label: 'Add New Deal',
            onClick: () => setShowNewDeal(true),
          }}
        />
      </div>

      {/* ── New deal dialog ────────────────────────────────────────────────── */}
      <NewDealDialog
        open={showNewDeal}
        onOpenChange={setShowNewDeal}
        onSubmit={handleNewDeal}
        properties={properties}
      />
    </div>
  );
}
