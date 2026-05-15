'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { motion, type Easing } from 'framer-motion';
import { CalendarDays } from 'lucide-react';
import {
  generateProperties,
  generateKpiSummary,
  aggregateFinancials,
  aggregateOccupancy,
  generateAlerts,
  generateDeals,
  generateNoiHistory,
} from '@/lib/seed-data';
import { PropertySelector } from '@/components/shared/property-selector';
import { AttentionBand } from '@/components/dashboard/attention-band';
import { CashFlowCard } from '@/components/dashboard/cash-flow-card';
import { OccupancyGauge } from '@/components/dashboard/occupancy-gauge';
import { IncomeExpenseMini } from '@/components/dashboard/income-expense-mini';
import { PipelineStatus } from '@/components/dashboard/pipeline-status';
import { ActivityFeed } from '@/components/dashboard/activity-feed';
import { cn } from '@/lib/utils';

// ── Animation variants ──────────────────────────────────────────────────────────

const EASE_OUT: Easing = 'easeOut';

const bandVariants = {
  hidden:  { opacity: 0, y: 16 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: EASE_OUT, delay: i * 0.08 },
  }),
};

// ── Date label ──────────────────────────────────────────────────────────────────

function TodayBadge() {
  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5">
      <CalendarDays className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
      <span className="text-xs text-muted-foreground">{today}</span>
    </div>
  );
}

// ── Page ────────────────────────────────────────────────────────────────────────

export default function DashboardPage() {
  const router = useRouter();

  // ── Seed data ──────────────────────────────────────────────────────────────
  const allProperties = React.useMemo(() => generateProperties(), []);

  const [selectedIds, setSelectedIds] = React.useState<number[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);

  // Simulate brief initial load
  React.useEffect(() => {
    const t = setTimeout(() => setIsLoading(false), 700);
    return () => clearTimeout(t);
  }, []);

  const activeProperties = React.useMemo(
    () =>
      selectedIds.length > 0
        ? allProperties.filter((p) => selectedIds.includes(p.id))
        : allProperties,
    [allProperties, selectedIds]
  );

  // ── KPI summary ────────────────────────────────────────────────────────────
  const kpi = React.useMemo(() => generateKpiSummary(), []);

  // ── Alerts ─────────────────────────────────────────────────────────────────
  const alerts = React.useMemo(() => generateAlerts(), []);

  // ── NOI history (sum across active properties, 12 months) ──────────────────
  const noiHistory = React.useMemo(() => {
    const months = 12;
    return Array.from({ length: months }, (_, i) =>
      activeProperties.reduce((sum, p) => {
        const h = generateNoiHistory(p.id, months);
        return sum + (h[i]?.noi ?? 0);
      }, 0)
    );
  }, [activeProperties]);

  // ── Current NOI (last month in history) ────────────────────────────────────
  const currentNoi = noiHistory[noiHistory.length - 1] ?? kpi.portfolioNoi;

  // ── Occupancy ──────────────────────────────────────────────────────────────
  const occupancy = React.useMemo(
    () => aggregateOccupancy(activeProperties),
    [activeProperties]
  );

  const occupancyRate = occupancy.rate;

  // ── Income vs expense (last 6 months) ──────────────────────────────────────
  const incomeExpenseData = React.useMemo(() => {
    return aggregateFinancials(activeProperties, 6).map((d) => ({
      label: d.label,
      income: d.income,
      expense: d.expense,
      noi: d.noi,
    }));
  }, [activeProperties]);

  // ── Deals ──────────────────────────────────────────────────────────────────
  const deals = React.useMemo(
    () => generateDeals(allProperties.map((p) => p.id)),
    [allProperties]
  );

  return (
    <div className="space-y-6 pb-8">
      {/* ── Band 0: Page header ──────────────────────────────────────────────── */}
      <motion.div
        custom={0}
        variants={bandVariants}
        initial="hidden"
        animate="visible"
        className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between"
      >
        <div>
          <h1 className="text-2xl font-semibold leading-tight text-foreground">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Real-time view of your portfolio health
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <TodayBadge />
          <PropertySelector
            properties={allProperties.map((p) => ({ id: p.id, name: p.name }))}
            selected={selectedIds}
            onChange={setSelectedIds}
            placeholder="All properties"
            className="w-[200px]"
          />
        </div>
      </motion.div>

      {/* ── Band 1: Attention cards ──────────────────────────────────────────── */}
      <motion.div
        custom={1}
        variants={bandVariants}
        initial="hidden"
        animate="visible"
      >
        <AttentionBand alerts={alerts} />
      </motion.div>

      {/* ── Band 2: Portfolio health grid (2×2) ─────────────────────────────── */}
      <motion.div
        custom={2}
        variants={bandVariants}
        initial="hidden"
        animate="visible"
      >
        <div
          className={cn(
            'grid gap-4',
            'grid-cols-1 sm:grid-cols-2 lg:grid-cols-2'
          )}
          aria-label="Portfolio health metrics"
        >
          {/* Card 1: Cash Flow / NOI */}
          <CashFlowCard
            noi={currentNoi}
            noiHistory={noiHistory}
            isLoading={isLoading}
          />

          {/* Card 2: Occupancy Gauge */}
          <OccupancyGauge
            occupancyRate={occupancyRate}
            vacantUnits={occupancy.vacant}
            totalUnits={occupancy.total}
            avgDaysOnMarket={24}
            isLoading={isLoading}
          />

          {/* Card 3: Income vs Expense mini chart */}
          <IncomeExpenseMini
            data={incomeExpenseData}
            isLoading={isLoading}
          />

          {/* Card 4: Deal Pipeline */}
          <PipelineStatus
            deals={deals}
            isLoading={isLoading}
            onNavigate={() => router.push('/dashboard/screening')}
          />
        </div>
      </motion.div>

      {/* ── Band 3: Activity feed (collapsible) ─────────────────────────────── */}
      <motion.div
        custom={3}
        variants={bandVariants}
        initial="hidden"
        animate="visible"
      >
        <ActivityFeed />
      </motion.div>
    </div>
  );
}
