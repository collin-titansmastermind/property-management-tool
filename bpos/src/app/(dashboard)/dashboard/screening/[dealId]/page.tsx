'use client';

import * as React from 'react';
import { useRouter, useParams } from 'next/navigation';
import {
  ArrowRight,
  Save,
  CheckCircle2,
  XCircle,
  MapPin,
  Building2,
  DollarSign,
  FileText,
  ChevronLeft,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/shared/status-badge';
import { UploadZone } from '@/components/shared/upload-zone';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { DealList, type DealListItem } from '@/components/modules/screening/deal-list';
import { ScreeningCriteria } from '@/components/modules/screening/screening-criteria';
import { NewDealDialog, type NewDealFormValues } from '@/components/modules/screening/new-deal-dialog';
import {
  generateDeals,
  generateProperties,
  generateScreeningCriteria,
  type ScreeningCriterion,
  type DealOutcome,
} from '@/lib/seed-data';
import { Plus } from 'lucide-react';

// ── Helpers ────────────────────────────────────────────────────────────────────

function fmtCurrency(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(0)}K`;
  return `$${n.toLocaleString()}`;
}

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

function deriveOutcome(criteria: ScreeningCriterion[]): DealOutcome {
  const evaluated = criteria.filter((c) => c.pass !== null);
  if (evaluated.length === 0) return 'IN_PROGRESS';
  const anyFail = criteria.some((c) => c.pass === false);
  const allPass = criteria.every((c) => c.pass === true);
  if (anyFail && evaluated.length >= criteria.length * 0.5) return 'FAIL';
  if (allPass) return 'PASS';
  return 'REVIEW';
}

function getScreeningDeals(): DealListItem[] {
  const all = generateDeals([1, 2, 3, 4, 5, 6]);
  return all
    .filter((d) => d.status === 'SCREENING')
    .map((d) => ({ ...d, outcome: OUTCOME_MAP[d.id] ?? 'IN_PROGRESS' }));
}

// ── Page ───────────────────────────────────────────────────────────────────────

export default function ScreeningDetailPage() {
  const router = useRouter();
  const params = useParams();
  const dealId = Number(params.dealId);

  const properties = React.useMemo(() => generateProperties(), []);
  const [deals, setDeals] = React.useState<DealListItem[]>(() => getScreeningDeals());
  const [search, setSearch] = React.useState('');
  const [filterOutcome, setFilterOutcome] = React.useState<DealOutcome | 'ALL'>('ALL');
  const [showNewDeal, setShowNewDeal] = React.useState(false);
  const [advanceDialog, setAdvanceDialog] = React.useState(false);
  const [saved, setSaved] = React.useState(false);

  const deal = deals.find((d) => d.id === dealId) ?? deals[0];

  const [criteria, setCriteria] = React.useState<ScreeningCriterion[]>(() =>
    generateScreeningCriteria(dealId)
  );
  const [notes, setNotes] = React.useState('');

  // Recalculate outcome from criteria
  const derivedOutcome: DealOutcome = React.useMemo(() => deriveOutcome(criteria), [criteria]);

  // Reset criteria when deal changes
  React.useEffect(() => {
    setCriteria(generateScreeningCriteria(dealId));
    setNotes('');
    setSaved(false);
  }, [dealId]);

  function handleSave() {
    setDeals((prev) =>
      prev.map((d) =>
        d.id === dealId ? { ...d, outcome: derivedOutcome } : d
      )
    );
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  function handleMarkPass() {
    const updated = criteria.map((c) => ({ ...c, pass: true as const }));
    setCriteria(updated);
    setDeals((prev) =>
      prev.map((d) => (d.id === dealId ? { ...d, outcome: 'PASS' } : d))
    );
  }

  function handleMarkFail() {
    setDeals((prev) =>
      prev.map((d) => (d.id === dealId ? { ...d, outcome: 'FAIL' } : d))
    );
  }

  function handleAdvance() {
    setAdvanceDialog(false);
    router.push(`/dashboard/underwriting`);
  }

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

  if (!deal) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-[var(--muted-foreground)]">Deal not found.</p>
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-57px)] overflow-hidden">
      {/* ── Left panel ────────────────────────────────────────────────────── */}
      <div className="w-[280px] shrink-0 border-r border-[var(--border)] flex flex-col overflow-hidden">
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
          selectedId={dealId}
          onSelect={(id) => router.push(`/dashboard/screening/${id}`)}
          phase="Screening"
          searchQuery={search}
          onSearch={setSearch}
          filterOutcome={filterOutcome}
          onFilterOutcome={setFilterOutcome}
          className="flex-1 overflow-hidden"
        />
      </div>

      {/* ── Right panel ───────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-auto">
        <div className="max-w-4xl mx-auto px-6 py-6 space-y-6">
          {/* Header */}
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <button
                  onClick={() => router.push('/dashboard/screening')}
                  className="flex items-center gap-1 text-xs text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Screening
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
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <StatusBadge status={derivedOutcome} />
              <Button
                size="sm"
                variant="outline"
                onClick={handleMarkPass}
                className="gap-1.5 text-[#22c97a] border-[#22c97a]/30 hover:bg-[#22c97a]/10"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Mark Pass
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={handleMarkFail}
                className="gap-1.5 text-[#e8504a] border-[#e8504a]/30 hover:bg-[#e8504a]/10"
              >
                <XCircle className="h-3.5 w-3.5" />
                Mark Fail
              </Button>
              <Button
                size="sm"
                onClick={() => setAdvanceDialog(true)}
                className="gap-1.5"
              >
                Advance to UW
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>

          {/* Deal info cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { icon: Building2, label: 'Type', value: deal.type },
              { icon: Building2, label: 'Units', value: `${deal.units} units` },
              { icon: DollarSign, label: 'Asking Price', value: fmtCurrency(deal.askingPrice) },
              { icon: DollarSign, label: 'Price / Unit', value: fmtCurrency(Math.round(deal.askingPrice / deal.units)) },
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

          {/* Screening criteria */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Screening Criteria</CardTitle>
              <p className="text-xs text-[var(--muted-foreground)]">
                Evaluate each criterion. The overall outcome updates automatically.
              </p>
            </CardHeader>
            <CardContent>
              <ScreeningCriteria
                criteria={criteria}
                onChange={setCriteria}
              />
            </CardContent>
          </Card>

          {/* Notes */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-[var(--muted-foreground)]" />
                <CardTitle className="text-base">Notes</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add screening notes, broker conversations, or any observations..."
                rows={5}
                className="w-full resize-none rounded-md border border-[var(--border)] bg-[var(--input)] px-3 py-2.5 text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--ring)] transition-colors"
              />
            </CardContent>
          </Card>

          {/* Document uploads */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Documents</CardTitle>
              <p className="text-xs text-[var(--muted-foreground)]">
                Upload OM, rent roll, T-12, photos, or any supporting materials.
              </p>
            </CardHeader>
            <CardContent>
              <UploadZone
                onUpload={(files) => console.log('Uploaded:', files)}
                accept=".pdf,.xlsx,.xls,.doc,.docx,.jpg,.png"
                maxSize={50 * 1024 * 1024}
                multiple
                label="Drop documents here or click to browse"
              />
            </CardContent>
          </Card>

          {/* Action bar */}
          <div className="flex items-center justify-between pt-2 pb-6">
            <p className="text-xs text-[var(--muted-foreground)]">
              Last updated: {new Date(deal.updatedAt).toLocaleDateString()}
            </p>
            <div className="flex items-center gap-2">
              {saved && (
                <span className="text-xs text-[#22c97a] flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Saved
                </span>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={handleSave}
                className="gap-1.5"
              >
                <Save className="h-3.5 w-3.5" />
                Save
              </Button>
              <Button size="sm" onClick={() => setAdvanceDialog(true)} className="gap-1.5">
                Advance to Underwriting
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
        title="Advance to Underwriting"
        description={`Move "${deal.name ?? deal.propertyAddress}" to the Underwriting phase? This indicates the deal passed initial screening.`}
        confirmLabel="Advance"
        onConfirm={handleAdvance}
      />

      <NewDealDialog
        open={showNewDeal}
        onOpenChange={setShowNewDeal}
        onSubmit={handleNewDeal}
        properties={properties}
      />
    </div>
  );
}
