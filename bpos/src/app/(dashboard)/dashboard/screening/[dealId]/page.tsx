'use client';

import * as React from 'react';
import { useRouter, useParams } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  ChevronLeft,
  MapPin,
  Building2,
  DollarSign,
  Users,
  Clock,
  Save,
  CheckCircle2,
  XCircle,
  FileText,
  TrendingUp,
  PanelRightClose,
  PanelRightOpen,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/shared/status-badge';
import { UploadZone } from '@/components/shared/upload-zone';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { ScreeningCriteria } from '@/components/modules/screening/screening-criteria';
import { PhaseStepper, DEAL_PHASES, getPhaseIndex } from '@/components/deals/phase-stepper';
import {
  generateDeals,
  generateScreeningCriteria,
  type ScreeningCriterion,
  type DealOutcome,
  type Deal,
} from '@/lib/seed-data';
import { cn } from '@/lib/utils';

// ── Helpers ────────────────────────────────────────────────────────────────────

function fmtCurrency(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(0)}K`;
  return `$${n.toLocaleString()}`;
}

function daysInPipeline(createdAt: string): number {
  return Math.max(0, Math.floor((Date.now() - new Date(createdAt).getTime()) / 86_400_000));
}

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

function deriveOutcome(criteria: ScreeningCriterion[]): DealOutcome {
  const evaluated = criteria.filter((c) => c.pass !== null);
  if (evaluated.length === 0) return 'IN_PROGRESS';
  const anyFail = criteria.some((c) => c.pass === false);
  const allPass = criteria.every((c) => c.pass === true);
  if (anyFail && evaluated.length >= criteria.length * 0.5) return 'FAIL';
  if (allPass) return 'PASS';
  return 'REVIEW';
}

// ── Phase content descriptors ──────────────────────────────────────────────────

const PHASE_CONTENT: Record<string, { title: string; description: string }> = {
  screening:    { title: 'Initial Screening',   description: 'Evaluate deal against acquisition criteria before investing resources.' },
  underwriting: { title: 'Underwriting',        description: 'Build proforma, model returns, and validate assumptions.' },
  diligence:    { title: 'Due Diligence',       description: 'Verify physical condition, legal title, and financial records.' },
  closing:      { title: 'LOI / PSA / Closing', description: 'Negotiate, execute, and close the deal.' },
};

// ── Mock phase history ─────────────────────────────────────────────────────────

const PHASE_HISTORY = [
  { phase: 'Screening',    date: '2 weeks ago',  note: 'Deal added to pipeline' },
  { phase: 'Underwriting', date: '10 days ago',  note: 'Passed initial screening' },
  { phase: 'Diligence',    date: '5 days ago',   note: 'UW complete — proceeding' },
];

// ── Seed deals (shared across renders via module-level cache) ──────────────────

const ALL_DEALS = generateDeals([1, 2, 3, 4, 5, 6]);

// ── Page ───────────────────────────────────────────────────────────────────────

export default function DealDetailPage() {
  const router = useRouter();
  const params = useParams();
  const dealId = Number(params.dealId);

  const deal: Deal | undefined = ALL_DEALS.find((d) => d.id === dealId) ?? ALL_DEALS[0];

  const [criteria, setCriteria] = React.useState<ScreeningCriterion[]>(() =>
    generateScreeningCriteria(dealId)
  );
  const [notes, setNotes] = React.useState('');
  const [saved, setSaved] = React.useState(false);
  const [advanceDialog, setAdvanceDialog] = React.useState(false);
  const [activePhase, setActivePhase] = React.useState(() =>
    DEAL_PHASES[getPhaseIndex(deal?.status ?? 'SCREENING')].id
  );
  const [sidebarOpen, setSidebarOpen] = React.useState(true);

  const derivedOutcome: DealOutcome = React.useMemo(() => deriveOutcome(criteria), [criteria]);

  // Sync activePhase when deal changes
  React.useEffect(() => {
    if (deal) {
      setActivePhase(DEAL_PHASES[getPhaseIndex(deal.status)].id);
      setCriteria(generateScreeningCriteria(dealId));
      setNotes('');
      setSaved(false);
    }
  }, [dealId, deal]);

  function handleSave() {
    setSaved(true);
    setTimeout(() => setSaved(false), 2200);
  }

  function handleAdvance() {
    setAdvanceDialog(false);
    router.push('/dashboard/screening');
  }

  if (!deal) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-[var(--muted-foreground)] text-sm">Deal not found.</p>
      </div>
    );
  }

  const phaseContent = PHASE_CONTENT[activePhase];
  const isScreeningPhase = activePhase === 'screening';
  const days = daysInPipeline(deal.createdAt);
  const initials = getInitials(deal.assignedTo);

  return (
    <div className="flex h-[calc(100vh-57px)] overflow-hidden">
      {/* ── Main panel ────────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-auto min-w-0">
        <div className={cn('mx-auto px-6 py-6 space-y-6', sidebarOpen ? 'max-w-3xl' : 'max-w-4xl')}>

          {/* Back navigation */}
          <button
            onClick={() => router.push('/dashboard/screening')}
            className="flex items-center gap-1 text-xs text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            All Deals
          </button>

          {/* ── Deal header ──────────────────────────────────────────────── */}
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="flex items-start justify-between gap-4"
          >
            <div className="min-w-0">
              <h1 className="text-xl font-semibold text-[var(--foreground)] truncate leading-tight">
                {deal.propertyAddress}
              </h1>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-sm text-[var(--muted-foreground)]">
                <span className="flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {deal.city}, {deal.state}
                </span>
                <span className="text-[var(--border)]">·</span>
                <span>{deal.type}</span>
                <span className="text-[var(--border)]">·</span>
                <span>{deal.units} units</span>
                <span className="text-[var(--border)]">·</span>
                <span className="font-mono tabular-nums font-medium text-[var(--foreground)]">
                  {fmtCurrency(deal.askingPrice)}
                </span>
              </div>

              {/* Assignee */}
              <div className="flex items-center gap-1.5 mt-2">
                <span
                  className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[var(--primary)]/15 text-[var(--primary)] text-[10px] font-semibold"
                  aria-hidden
                >
                  {initials}
                </span>
                <span className="text-xs text-[var(--muted-foreground)]">{deal.assignedTo}</span>
              </div>
            </div>

            {/* Status + actions */}
            <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
              <StatusBadge status={deal.status} />
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setSidebarOpen((v) => !v)}
                className="h-8 w-8 p-0"
                title={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
              >
                {sidebarOpen
                  ? <PanelRightClose className="h-4 w-4" />
                  : <PanelRightOpen className="h-4 w-4" />
                }
              </Button>
            </div>
          </motion.div>

          {/* ── Phase stepper ─────────────────────────────────────────────── */}
          <Card className="px-6 py-4">
            <PhaseStepper
              currentStatus={deal.status}
              onStepClick={(phaseId) => setActivePhase(phaseId)}
            />
          </Card>

          {/* ── Phase content area ────────────────────────────────────────── */}
          <motion.div
            key={activePhase}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18 }}
            className="space-y-5"
          >
            {/* Phase title */}
            <div>
              <h2 className="text-base font-semibold text-[var(--foreground)]">
                {phaseContent.title}
              </h2>
              <p className="text-xs text-[var(--muted-foreground)] mt-0.5">
                {phaseContent.description}
              </p>
            </div>

            {/* Metrics row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { icon: Building2, label: 'Type',        value: deal.type },
                { icon: Users,     label: 'Units',       value: `${deal.units} units` },
                { icon: DollarSign, label: 'Asking',     value: fmtCurrency(deal.askingPrice) },
                { icon: DollarSign, label: 'Per Unit',   value: fmtCurrency(Math.round(deal.askingPrice / deal.units)) },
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

            {/* Screening-specific content */}
            {isScreeningPhase && (
              <>
                {/* Screening criteria */}
                <Card>
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <CardTitle className="text-base">Screening Criteria</CardTitle>
                        <p className="text-xs text-[var(--muted-foreground)] mt-0.5">
                          Evaluate each criterion. Overall outcome updates automatically.
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setCriteria((c) => c.map((x) => ({ ...x, pass: true as const })))}
                          className="gap-1.5 text-[#22c97a] border-[#22c97a]/30 hover:bg-[#22c97a]/10 h-7 text-xs"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          All Pass
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setCriteria((c) => c.map((x) => ({ ...x, pass: null })))}
                          className="gap-1.5 h-7 text-xs"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Reset
                        </Button>
                      </div>
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                      <span className="text-xs text-[var(--muted-foreground)]">Outcome:</span>
                      <StatusBadge status={derivedOutcome} />
                    </div>
                  </CardHeader>
                  <CardContent>
                    <ScreeningCriteria criteria={criteria} onChange={setCriteria} />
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

                {/* Documents */}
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
              </>
            )}

            {/* Placeholder content for non-screening phases */}
            {!isScreeningPhase && (
              <Card>
                <CardContent className="py-12">
                  <div className="flex flex-col items-center justify-center text-center gap-3">
                    <div className="rounded-full bg-[var(--muted)] p-4">
                      <TrendingUp className="h-6 w-6 text-[var(--muted-foreground)]" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-[var(--foreground)]">
                        {phaseContent.title} workspace
                      </p>
                      <p className="text-xs text-[var(--muted-foreground)] mt-1 max-w-xs">
                        {phaseContent.description} Content for this phase is coming soon.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Action bar */}
            <div className="flex items-center justify-between pt-2 pb-6">
              <p className="text-xs text-[var(--muted-foreground)]">
                Last updated: {new Date(deal.updatedAt).toLocaleDateString()}
              </p>
              <div className="flex items-center gap-2">
                {saved && (
                  <motion.span
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    className="text-xs text-[#22c97a] flex items-center gap-1"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Saved
                  </motion.span>
                )}
                <Button variant="outline" size="sm" onClick={handleSave} className="gap-1.5">
                  <Save className="h-3.5 w-3.5" />
                  Save
                </Button>
                <Button size="sm" onClick={() => setAdvanceDialog(true)} className="gap-1.5">
                  Advance Phase
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* ── Right sidebar ──────────────────────────────────────────────────── */}
      <motion.aside
        initial={false}
        animate={{ width: sidebarOpen ? 280 : 0, opacity: sidebarOpen ? 1 : 0 }}
        transition={{ duration: 0.22, ease: 'easeInOut' }}
        className="shrink-0 border-l border-[var(--border)] overflow-hidden flex flex-col"
      >
        <div className="w-[280px] flex flex-col h-full overflow-y-auto">
          {/* Sidebar header */}
          <div className="px-4 py-4 border-b border-[var(--border)] shrink-0">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
              Deal Summary
            </h3>
          </div>

          {/* Deal summary card */}
          <div className="px-4 py-4 border-b border-[var(--border)] space-y-3">
            {[
              { label: 'Address',    value: deal.propertyAddress },
              { label: 'Location',   value: `${deal.city}, ${deal.state}` },
              { label: 'Type',       value: deal.type },
              { label: 'Units',      value: `${deal.units}` },
              { label: 'Price',      value: fmtCurrency(deal.askingPrice), mono: true },
              { label: 'Per Unit',   value: fmtCurrency(Math.round(deal.askingPrice / deal.units)), mono: true },
              { label: 'Days in Pipeline', value: `${days} days`, mono: true },
            ].map(({ label, value, mono }) => (
              <div key={label} className="flex items-start justify-between gap-2">
                <span className="text-xs text-[var(--muted-foreground)] shrink-0">{label}</span>
                <span
                  className={cn(
                    'text-xs font-medium text-[var(--foreground)] text-right',
                    mono && 'font-mono tabular-nums'
                  )}
                >
                  {value}
                </span>
              </div>
            ))}
          </div>

          {/* Quick actions */}
          <div className="px-4 py-4 border-b border-[var(--border)] space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)] mb-3">
              Quick Actions
            </h4>
            <Button
              size="sm"
              className="w-full gap-1.5 justify-start"
              onClick={() => setAdvanceDialog(true)}
            >
              <ArrowRight className="h-3.5 w-3.5" />
              Advance to Next Phase
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="w-full gap-1.5 justify-start text-[var(--muted-foreground)]"
              onClick={() => router.push('/dashboard/screening')}
            >
              <XCircle className="h-3.5 w-3.5" />
              Archive Deal
            </Button>
          </div>

          {/* Phase history timeline */}
          <div className="px-4 py-4 flex-1">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)] mb-3">
              Phase History
            </h4>
            <div className="space-y-3">
              {PHASE_HISTORY.map((entry, i) => (
                <div key={i} className="flex gap-3">
                  {/* Timeline dot */}
                  <div className="flex flex-col items-center">
                    <div className="h-2 w-2 rounded-full bg-[var(--primary)] shrink-0 mt-1" />
                    {i < PHASE_HISTORY.length - 1 && (
                      <div className="w-px flex-1 bg-[var(--border)] mt-1 mb-0" />
                    )}
                  </div>
                  <div className="pb-3 min-w-0">
                    <p className="text-xs font-medium text-[var(--foreground)]">{entry.phase}</p>
                    <p className="text-xs text-[var(--muted-foreground)] mt-0.5">{entry.note}</p>
                    <p className="text-[10px] text-[var(--muted-foreground)] mt-0.5 opacity-70">
                      {entry.date}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </motion.aside>

      {/* ── Advance dialog ─────────────────────────────────────────────────── */}
      <ConfirmDialog
        open={advanceDialog}
        onOpenChange={setAdvanceDialog}
        title="Advance Deal Phase"
        description={`Move "${deal.propertyAddress}" to the next phase? This action records the phase transition.`}
        confirmLabel="Advance"
        onConfirm={handleAdvance}
      />
    </div>
  );
}
