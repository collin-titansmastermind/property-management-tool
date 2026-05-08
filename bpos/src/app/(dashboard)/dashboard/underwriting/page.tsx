'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Calculator } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DealList, type DealListItem } from '@/components/modules/screening/deal-list';
import { EmptyState } from '@/components/shared/empty-state';
import { generateDeals, type DealOutcome } from '@/lib/seed-data';

// ── Seed ──────────────────────────────────────────────────────────────────────

const OUTCOME_MAP: Record<number, DealOutcome> = {
  3: 'IN_PROGRESS',
  5: 'REVIEW',
  7: 'PASS',
  8: 'IN_PROGRESS',
};

function getUnderwritingDeals(): DealListItem[] {
  const all = generateDeals([1, 2, 3, 4, 5, 6]);
  return all
    .filter((d) => d.status === 'UNDERWRITING')
    .map((d) => ({ ...d, outcome: OUTCOME_MAP[d.id] ?? 'IN_PROGRESS' }));
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function UnderwritingPage() {
  const router = useRouter();
  const [deals] = React.useState<DealListItem[]>(() => getUnderwritingDeals());
  const [search, setSearch] = React.useState('');
  const [filterOutcome, setFilterOutcome] = React.useState<DealOutcome | 'ALL'>('ALL');

  return (
    <div className="flex h-[calc(100vh-57px)] overflow-hidden">
      {/* Left panel */}
      <div className="w-[280px] shrink-0 border-r border-[var(--border)] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-3 py-3 border-b border-[var(--border)] shrink-0">
          <div>
            <h2 className="text-sm font-semibold text-[var(--foreground)]">Underwriting</h2>
            <p className="text-xs text-[var(--muted-foreground)]">{deals.length} deals</p>
          </div>
        </div>

        <DealList
          deals={deals}
          selectedId={null}
          onSelect={(id) => router.push(`/dashboard/underwriting/${id}`)}
          phase="Underwriting"
          searchQuery={search}
          onSearch={setSearch}
          filterOutcome={filterOutcome}
          onFilterOutcome={setFilterOutcome}
          className="flex-1 overflow-hidden"
        />
      </div>

      {/* Right panel — empty state */}
      <div className="flex-1 overflow-auto flex items-center justify-center">
        <EmptyState
          icon={Calculator}
          title="Select a deal to underwrite"
          description="Choose a deal from the list to view assumptions, proforma, returns, and loan scenarios."
        />
      </div>
    </div>
  );
}
