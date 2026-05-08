'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { ClipboardCheck } from 'lucide-react';
import { DealList, type DealListItem } from '@/components/modules/screening/deal-list';
import { EmptyState } from '@/components/shared/empty-state';
import { generateDeals, type DealOutcome } from '@/lib/seed-data';

// ── Seed ──────────────────────────────────────────────────────────────────────

const OUTCOME_MAP: Record<number, DealOutcome> = {
  4: 'IN_PROGRESS',
  6: 'REVIEW',
  10: 'IN_PROGRESS',
};

function getDiligenceDeals(): DealListItem[] {
  const all = generateDeals([1, 2, 3, 4, 5, 6]);
  return all
    .filter((d) => d.status === 'DILIGENCE')
    .map((d) => ({ ...d, outcome: OUTCOME_MAP[d.id] ?? 'IN_PROGRESS' }));
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function DiligencePage() {
  const router = useRouter();
  const [deals] = React.useState<DealListItem[]>(() => getDiligenceDeals());
  const [search, setSearch] = React.useState('');
  const [filterOutcome, setFilterOutcome] = React.useState<DealOutcome | 'ALL'>('ALL');

  return (
    <div className="flex h-[calc(100vh-57px)] overflow-hidden">
      {/* Left panel */}
      <div className="w-[280px] shrink-0 border-r border-[var(--border)] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-3 py-3 border-b border-[var(--border)] shrink-0">
          <div>
            <h2 className="text-sm font-semibold text-[var(--foreground)]">Due Diligence</h2>
            <p className="text-xs text-[var(--muted-foreground)]">{deals.length} deals</p>
          </div>
        </div>

        <DealList
          deals={deals}
          selectedId={null}
          onSelect={(id) => router.push(`/dashboard/diligence/${id}`)}
          phase="Diligence"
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
          icon={ClipboardCheck}
          title="Select a deal to review"
          description="Choose a deal from the list to work through the due diligence checklist and review risk flags."
        />
      </div>
    </div>
  );
}
