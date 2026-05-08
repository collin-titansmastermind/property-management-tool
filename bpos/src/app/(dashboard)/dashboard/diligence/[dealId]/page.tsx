'use client';

import * as React from 'react';
import { useRouter, useParams } from 'next/navigation';
import {
  ArrowRight,
  Save,
  CheckCircle2,
  MapPin,
  Building2,
  DollarSign,
  ChevronLeft,
  FileCheck2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { StatusBadge } from '@/components/shared/status-badge';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { UploadZone } from '@/components/shared/upload-zone';
import { DealList, type DealListItem } from '@/components/modules/screening/deal-list';
import { DiligenceChecklist } from '@/components/modules/diligence/diligence-checklist';
import { RiskPanel } from '@/components/modules/diligence/risk-panel';
import {
  generateDeals,
  generateDiligenceChecklist,
  generateRiskFlags,
  type DiligenceCategory,
  type DealOutcome,
} from '@/lib/seed-data';

// ── Helpers ────────────────────────────────────────────────────────────────────

function fmtCurrency(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(0)}K`;
  return `$${n.toLocaleString()}`;
}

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

function calcOverallProgress(categories: DiligenceCategory[]): number {
  const allItems = categories.flatMap((c) => c.items);
  if (allItems.length === 0) return 0;
  const checked = allItems.filter((i) => i.checked).length;
  return Math.round((checked / allItems.length) * 100);
}

// ── Page ───────────────────────────────────────────────────────────────────────

export default function DiligenceDetailPage() {
  const router = useRouter();
  const params = useParams();
  const dealId = Number(params.dealId);

  const [deals] = React.useState<DealListItem[]>(() => getDiligenceDeals());
  const [search, setSearch] = React.useState('');
  const [filterOutcome, setFilterOutcome] = React.useState<DealOutcome | 'ALL'>('ALL');
  const [advanceDialog, setAdvanceDialog] = React.useState(false);
  const [saved, setSaved] = React.useState(false);

  const deal = deals.find((d) => d.id === dealId) ?? deals[0];

  const [categories, setCategories] = React.useState<DiligenceCategory[]>(() =>
    generateDiligenceChecklist(dealId)
  );
  const riskFlags = React.useMemo(() => generateRiskFlags(dealId), [dealId]);

  // Reset when deal changes
  React.useEffect(() => {
    setCategories(generateDiligenceChecklist(dealId));
    setSaved(false);
  }, [dealId]);

  const overallProgress = React.useMemo(
    () => calcOverallProgress(categories),
    [categories]
  );

  const totalItems = categories.flatMap((c) => c.items).length;
  const completedItems = categories.flatMap((c) => c.items).filter((i) => i.checked).length;

  function handleSave() {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  function handleAdvance() {
    setAdvanceDialog(false);
    router.push('/dashboard');
  }

  if (!deal) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-[var(--muted-foreground)]">Deal not found.</p>
      </div>
    );
  }

  const progressColor =
    overallProgress >= 80
      ? 'text-[#22c97a]'
      : overallProgress >= 40
      ? 'text-[#f5a623]'
      : 'text-[#e8504a]';

  return (
    <div className="flex h-[calc(100vh-57px)] overflow-hidden">
      {/* ── Left panel ────────────────────────────────────────────────────── */}
      <div className="w-[280px] shrink-0 border-r border-[var(--border)] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-3 py-3 border-b border-[var(--border)] shrink-0">
          <div>
            <h2 className="text-sm font-semibold text-[var(--foreground)]">Due Diligence</h2>
            <p className="text-xs text-[var(--muted-foreground)]">{deals.length} deals</p>
          </div>
        </div>

        <DealList
          deals={deals}
          selectedId={dealId}
          onSelect={(id) => router.push(`/dashboard/diligence/${id}`)}
          phase="Diligence"
          searchQuery={search}
          onSearch={setSearch}
          filterOutcome={filterOutcome}
          onFilterOutcome={setFilterOutcome}
          className="flex-1 overflow-hidden"
        />
      </div>

      {/* ── Right panel ───────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-auto">
        <div className="max-w-5xl mx-auto px-6 py-6 space-y-6">
          {/* Header */}
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 mb-1">
                <button
                  onClick={() => router.push('/dashboard/diligence')}
                  className="flex items-center gap-1 text-xs text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Due Diligence
                </button>
              </div>
              <h1 className="font-display text-xl font-semibold text-[var(--foreground)] truncate">
                {deal.name ?? deal.propertyAddress}
              </h1>
              <div className="flex items-center gap-2 mt-1">
                <MapPin className="h-3.5 w-3.5 text-[var(--muted-foreground)]" />
                <span className="text-sm text-[var(--muted-foreground)]">
                  {deal.propertyAddress}, {deal.city}, {deal.state}
                </span>
              </div>

              {/* Progress bar */}
              <div className="mt-3 flex items-center gap-3">
                <Progress value={overallProgress} className="h-2 flex-1 max-w-xs" />
                <span className={`text-sm font-semibold tabular-nums font-mono ${progressColor}`}>
                  {overallProgress}%
                </span>
                <span className="text-xs text-[var(--muted-foreground)]">
                  {completedItems}/{totalItems} items
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <StatusBadge status={deal.outcome ?? 'IN_PROGRESS'} />
              <Button size="sm" onClick={() => setAdvanceDialog(true)} className="gap-1.5">
                Advance to LOI
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>

          {/* Deal summary cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { icon: Building2, label: 'Type', value: deal.type },
              { icon: Building2, label: 'Units', value: `${deal.units} units` },
              { icon: DollarSign, label: 'Asking Price', value: fmtCurrency(deal.askingPrice) },
              { icon: FileCheck2, label: 'Completion', value: `${overallProgress}%` },
            ].map(({ icon: Icon, label, value }) => (
              <div key={label} className="rounded-lg border border-[var(--border)] bg-[var(--card)] px-4 py-3">
                <div className="flex items-center gap-1.5 mb-1">
                  <Icon className="h-3.5 w-3.5 text-[var(--muted-foreground)]" />
                  <span className="text-xs font-medium uppercase tracking-wider text-[var(--muted-foreground)]">
                    {label}
                  </span>
                </div>
                <p className="text-sm font-semibold text-[var(--foreground)] font-mono tabular-nums">
                  {value}
                </p>
              </div>
            ))}
          </div>

          {/* Two-column layout: checklist + risk panel */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            {/* Checklist — takes 2/3 */}
            <div className="lg:col-span-2">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Due Diligence Checklist</CardTitle>
                  <p className="text-xs text-[var(--muted-foreground)]">
                    Check off each item as it is completed. Add notes inline.
                  </p>
                </CardHeader>
                <CardContent>
                  <DiligenceChecklist
                    categories={categories}
                    onChange={setCategories}
                  />
                </CardContent>
              </Card>
            </div>

            {/* Risk panel + documents — takes 1/3 */}
            <div className="space-y-4 lg:sticky lg:top-6">
              <RiskPanel flags={riskFlags} />

              {/* Document uploads */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm">Supporting Documents</CardTitle>
                </CardHeader>
                <CardContent>
                  <UploadZone
                    onUpload={(files) => console.log('Uploaded:', files)}
                    accept=".pdf,.xlsx,.xls,.doc,.docx,.jpg,.png"
                    maxSize={50 * 1024 * 1024}
                    multiple
                    label="Drop reports, inspections, or photos"
                  />
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Action bar */}
          <div className="flex items-center justify-between pt-2 pb-6">
            <p className="text-xs text-[var(--muted-foreground)]">
              Assigned to {deal.assignedTo} &middot; Created {new Date(deal.createdAt).toLocaleDateString()}
            </p>
            <div className="flex items-center gap-2">
              {saved && (
                <span className="text-xs text-[#22c97a] flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Saved
                </span>
              )}
              <Button variant="outline" size="sm" onClick={handleSave} className="gap-1.5">
                <Save className="h-3.5 w-3.5" />
                Save Progress
              </Button>
              <Button size="sm" onClick={() => setAdvanceDialog(true)} className="gap-1.5">
                Advance to LOI
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* ── Dialogs ────────────────────────────────────────────────────────── */}
      <ConfirmDialog
        open={advanceDialog}
        onOpenChange={setAdvanceDialog}
        title="Advance to Letter of Intent"
        description={`Move "${deal.name ?? deal.propertyAddress}" to the LOI phase? Make sure all critical diligence items are complete.`}
        confirmLabel="Advance to LOI"
        onConfirm={handleAdvance}
      />
    </div>
  );
}
