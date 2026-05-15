'use client';

import * as React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, LayoutGrid, List, Archive } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { generateDeals, generateProperties } from '@/lib/seed-data';
import { PipelineBoard } from '@/components/deals/pipeline-board';
import { DealListTable } from '@/components/deals/deal-list-table';
import { PipelineHealthBar } from '@/components/deals/pipeline-health-bar';
import { NewDealDialog, type NewDealFormValues } from '@/components/modules/screening/new-deal-dialog';
import type { Deal } from '@/lib/seed-data';

// ── Types ──────────────────────────────────────────────────────────────────────

type ViewMode = 'board' | 'list';

// ── Seed data ──────────────────────────────────────────────────────────────────

function getInitialDeals(): Deal[] {
  return generateDeals([1, 2, 3, 4, 5, 6]);
}

// ── Page ───────────────────────────────────────────────────────────────────────

export default function DealsPage() {
  const properties = React.useMemo(() => generateProperties(), []);
  const [deals, setDeals] = React.useState<Deal[]>(getInitialDeals);
  const [view, setView] = React.useState<ViewMode>('board');
  const [showArchived, setShowArchived] = React.useState(false);
  const [showNewDeal, setShowNewDeal] = React.useState(false);

  // Deals surfaced to the table view — include archived when toggled on
  const visibleDeals = React.useMemo(() => {
    if (showArchived) return deals;
    return deals.filter((d) => d.status !== 'CLOSED' && d.status !== 'DEAD');
  }, [deals, showArchived]);

  function handleNewDeal(values: NewDealFormValues) {
    const newDeal: Deal = {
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
    };
    setDeals((prev) => [newDeal, ...prev]);
    setShowNewDeal(false);
  }

  return (
    <div className="flex flex-col h-[calc(100vh-57px)] overflow-hidden">
      {/* ── Top bar ────────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)] shrink-0 gap-4">
        {/* Title */}
        <h1 className="text-xl font-semibold text-[var(--foreground)] leading-none">
          Deals
        </h1>

        {/* Controls */}
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {/* Archive toggle */}
          <button
            onClick={() => setShowArchived((v) => !v)}
            className={cn(
              'flex items-center gap-1.5 rounded-md px-3 h-8 text-xs font-medium transition-colors border',
              showArchived
                ? 'bg-[var(--primary)]/10 border-[var(--primary)]/30 text-[var(--primary)]'
                : 'border-[var(--border)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--muted)]'
            )}
          >
            <Archive className="h-3.5 w-3.5" />
            Include archived
          </button>

          {/* View toggle */}
          <div className="flex items-center rounded-md border border-[var(--border)] overflow-hidden h-8">
            <button
              onClick={() => setView('board')}
              className={cn(
                'flex items-center gap-1.5 px-3 h-full text-xs font-medium transition-colors',
                view === 'board'
                  ? 'bg-[var(--primary)] text-white'
                  : 'text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]'
              )}
              title="Board view"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Board</span>
            </button>
            <button
              onClick={() => setView('list')}
              className={cn(
                'flex items-center gap-1.5 px-3 h-full text-xs font-medium transition-colors border-l border-[var(--border)]',
                view === 'list'
                  ? 'bg-[var(--primary)] text-white'
                  : 'text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]'
              )}
              title="List view"
            >
              <List className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">List</span>
            </button>
          </div>

          {/* New deal button */}
          <Button size="sm" onClick={() => setShowNewDeal(true)} className="gap-1.5 h-8">
            <Plus className="h-3.5 w-3.5" />
            New Deal
          </Button>
        </div>
      </div>

      {/* ── Health bar ─────────────────────────────────────────────────────── */}
      <PipelineHealthBar deals={deals} />

      {/* ── Content area ───────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-hidden relative">
        <AnimatePresence mode="wait">
          {view === 'board' ? (
            <motion.div
              key="board"
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.18 }}
              className="h-full overflow-hidden"
            >
              <PipelineBoard deals={deals} showArchived={showArchived} />
            </motion.div>
          ) : (
            <motion.div
              key="list"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 12 }}
              transition={{ duration: 0.18 }}
              className="h-full overflow-auto"
            >
              <DealListTable deals={visibleDeals} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ── New deal dialog ─────────────────────────────────────────────────── */}
      <NewDealDialog
        open={showNewDeal}
        onOpenChange={setShowNewDeal}
        onSubmit={handleNewDeal}
        properties={properties}
      />
    </div>
  );
}
