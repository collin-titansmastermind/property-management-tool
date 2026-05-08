'use client';

import * as React from 'react';
import { useRouter, useParams } from 'next/navigation';
import {
  ArrowRight,
  Save,
  CheckCircle2,
  MapPin,
  DollarSign,
  Building2,
  ChevronLeft,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { StatusBadge } from '@/components/shared/status-badge';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { DealList, type DealListItem } from '@/components/modules/screening/deal-list';
import { AssumptionsForm } from '@/components/modules/underwriting/assumptions-form';
import { ProformaTable } from '@/components/modules/underwriting/proforma-table';
import { ReturnsSummary } from '@/components/modules/underwriting/returns-summary';
import { LoanScenarios } from '@/components/modules/underwriting/loan-scenarios';
import {
  generateDeals,
  generateUnderwritingAssumptions,
  buildProforma,
  generateLoanScenarios,
  type DealOutcome,
  type UnderwritingAssumptions,
} from '@/lib/seed-data';

// ── Helpers ────────────────────────────────────────────────────────────────────

function fmtCurrency(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(0)}K`;
  return `$${n.toLocaleString()}`;
}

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

// ── Page ───────────────────────────────────────────────────────────────────────

export default function UnderwritingDetailPage() {
  const router = useRouter();
  const params = useParams();
  const dealId = Number(params.dealId);

  const [deals] = React.useState<DealListItem[]>(() => getUnderwritingDeals());
  const [search, setSearch] = React.useState('');
  const [filterOutcome, setFilterOutcome] = React.useState<DealOutcome | 'ALL'>('ALL');
  const [advanceDialog, setAdvanceDialog] = React.useState(false);
  const [saved, setSaved] = React.useState(false);

  const deal = deals.find((d) => d.id === dealId) ?? deals[0];

  const [assumptions, setAssumptions] = React.useState<UnderwritingAssumptions>(() =>
    generateUnderwritingAssumptions(dealId)
  );

  // Proforma & loan scenarios auto-recalculate from assumptions
  const proforma = React.useMemo(() => buildProforma(assumptions), [assumptions]);
  const loanScenarios = React.useMemo(() => generateLoanScenarios(assumptions), [assumptions]);

  // Reset when deal changes
  React.useEffect(() => {
    setAssumptions(generateUnderwritingAssumptions(dealId));
    setSaved(false);
  }, [dealId]);

  function handleSave() {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  function handleAdvance() {
    setAdvanceDialog(false);
    router.push('/dashboard/diligence');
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
            <h2 className="text-sm font-semibold text-[var(--foreground)]">Underwriting</h2>
            <p className="text-xs text-[var(--muted-foreground)]">{deals.length} deals</p>
          </div>
        </div>

        <DealList
          deals={deals}
          selectedId={dealId}
          onSelect={(id) => router.push(`/dashboard/underwriting/${id}`)}
          phase="Underwriting"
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
            <div className="min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <button
                  onClick={() => router.push('/dashboard/underwriting')}
                  className="flex items-center gap-1 text-xs text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Underwriting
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
              <StatusBadge status={deal.outcome ?? 'IN_PROGRESS'} />
              <Button
                size="sm"
                onClick={() => setAdvanceDialog(true)}
                className="gap-1.5"
              >
                Advance to Diligence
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
              { icon: DollarSign, label: 'Purchase Price', value: fmtCurrency(assumptions.purchasePrice) },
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

          {/* Tabbed workspace */}
          <Tabs defaultValue="assumptions">
            <TabsList className="mb-4">
              <TabsTrigger value="assumptions">Assumptions</TabsTrigger>
              <TabsTrigger value="proforma">Proforma</TabsTrigger>
              <TabsTrigger value="returns">Returns</TabsTrigger>
              <TabsTrigger value="loans">Loan Scenarios</TabsTrigger>
            </TabsList>

            <TabsContent value="assumptions">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Deal Assumptions</CardTitle>
                  <p className="text-xs text-[var(--muted-foreground)]">
                    Proforma, returns, and loan scenarios update automatically as you edit.
                  </p>
                </CardHeader>
                <CardContent>
                  <AssumptionsForm
                    assumptions={assumptions}
                    onChange={setAssumptions}
                  />
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="proforma">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">
                    {assumptions.holdPeriodYears}-Year Proforma
                  </CardTitle>
                  <p className="text-xs text-[var(--muted-foreground)]">
                    All figures derive from your assumptions. Edit them on the Assumptions tab.
                  </p>
                </CardHeader>
                <CardContent className="p-0 pb-4">
                  <ProformaTable data={proforma} />
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="returns">
              <ReturnsSummary assumptions={assumptions} proforma={proforma} />
            </TabsContent>

            <TabsContent value="loans">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Loan Scenario Comparison</CardTitle>
                </CardHeader>
                <CardContent>
                  <LoanScenarios scenarios={loanScenarios} />
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          {/* Action bar */}
          <div className="flex items-center justify-between pt-2 pb-6">
            <p className="text-xs text-[var(--muted-foreground)]">
              Assigned to {deal.assignedTo}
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
                Save
              </Button>
              <Button size="sm" onClick={() => setAdvanceDialog(true)} className="gap-1.5">
                Advance to Diligence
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
        title="Advance to Diligence"
        description={`Move "${deal.name ?? deal.propertyAddress}" to the Due Diligence phase? This indicates the deal passed underwriting review.`}
        confirmLabel="Advance"
        onConfirm={handleAdvance}
      />
    </div>
  );
}
