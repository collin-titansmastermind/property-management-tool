'use client';

import * as React from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  ChevronLeft,
  Search,
  Lock,
  Send,
  FileEdit,
  History,
  CheckCircle2,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { SignoffBanner } from '@/components/shared/signoff-banner';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { GateChecklist } from '@/components/modules/planlock/gate-checklist';
import { ApprovalCards } from '@/components/modules/planlock/approval-cards';
import { AmendmentDialog } from '@/components/modules/planlock/amendment-dialog';
import { BudgetView } from '@/components/modules/planlock/budget-view';
import {
  generatePlanLockProperties,
  generatePlanLock,
  type PlanLockPropertyRow,
  type PlanLockData,
  type PlanLockState,
  type PlanGate,
  type PlanApproval,
  type PlanAmendment,
} from '@/lib/seed-data';

// ── Helpers ─────────────────────────────────────────────────────────────────

const STATE_COLORS: Record<PlanLockState, string> = {
  DRAFT: 'text-[var(--muted-foreground)]',
  PENDING: 'text-[#f5a623]',
  LOCKED: 'text-[#22c97a]',
  AMENDED: 'text-[#9b7aff]',
};

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric',
    });
  } catch { return iso; }
}

interface PropertyItemProps {
  row: PlanLockPropertyRow;
  isSelected: boolean;
  onClick: () => void;
}

function PropertyItem({ row, isSelected, onClick }: PropertyItemProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'w-full text-left px-3 py-3 rounded-lg transition-colors border',
        isSelected
          ? 'bg-[var(--primary)]/10 border-[var(--primary)]/30'
          : 'hover:bg-[var(--muted)]/50 border-transparent hover:border-[var(--border)]'
      )}
    >
      <div className="flex items-start justify-between gap-2 mb-1">
        <p className="text-xs font-semibold text-[var(--foreground)] leading-tight truncate flex-1">
          {row.propertyName}
        </p>
        <span className={cn('text-[10px] font-semibold shrink-0', STATE_COLORS[row.planState])}>
          {row.planState}
        </span>
      </div>
      <p className="text-[10px] text-[var(--muted-foreground)]">{row.city}, {row.state}</p>
    </button>
  );
}

function AmendmentRow({ amendment }: { amendment: PlanAmendment }) {
  const statusConfig = {
    pending: { color: 'text-[#f5a623]', icon: Clock, label: 'Pending' },
    approved: { color: 'text-[#22c97a]', icon: CheckCircle2, label: 'Approved' },
    rejected: { color: 'text-[#e8504a]', icon: AlertTriangle, label: 'Rejected' },
  };
  const config = statusConfig[amendment.status];
  const Icon = config.icon;

  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--card)] p-4 space-y-2">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-[var(--foreground)]">
            Requested by {amendment.requestedBy}
          </p>
          <p className="text-xs text-[var(--muted-foreground)]">
            {formatDate(amendment.requestedAt)}
          </p>
        </div>
        <div className={cn('flex items-center gap-1.5 text-xs font-medium', config.color)}>
          <Icon className="h-3.5 w-3.5" />
          {config.label}
        </div>
      </div>
      <div className="space-y-1">
        <p className="text-xs font-medium text-[var(--muted-foreground)] uppercase tracking-wider">Reason</p>
        <p className="text-sm text-[var(--foreground)]">{amendment.reason}</p>
      </div>
      <div className="space-y-1">
        <p className="text-xs font-medium text-[var(--muted-foreground)] uppercase tracking-wider">Changes</p>
        <p className="text-sm text-[var(--foreground)]">{amendment.changesSummary}</p>
      </div>
      {amendment.resolvedAt && (
        <p className="text-xs text-[var(--muted-foreground)]">
          Resolved {formatDate(amendment.resolvedAt)}
        </p>
      )}
    </div>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function PlanLockDetailPage() {
  const params = useParams();
  const router = useRouter();
  const propertyId = Number(params.propertyId);

  const [allRows] = React.useState<PlanLockPropertyRow[]>(() => generatePlanLockProperties());
  const [search, setSearch] = React.useState('');

  const [plan, setPlan] = React.useState<PlanLockData>(() => generatePlanLock(propertyId));

  const [submitDialog, setSubmitDialog] = React.useState(false);
  const [amendmentDialogOpen, setAmendmentDialogOpen] = React.useState(false);

  // Reset when property changes
  React.useEffect(() => {
    setPlan(generatePlanLock(propertyId));
  }, [propertyId]);

  const filteredRows = allRows.filter((r) =>
    r.propertyName.toLowerCase().includes(search.toLowerCase())
  );

  // ── State transitions ──────────────────────────────────────────────────

  function handleSubmitForApproval() {
    setPlan((prev) => ({ ...prev, state: 'PENDING' as PlanLockState, submittedAt: new Date().toISOString() }));
    setSubmitDialog(false);
  }

  function handleApprove(approvalId: string) {
    setPlan((prev) => {
      const updatedApprovals = prev.approvals.map((a): PlanApproval =>
        a.id === approvalId
          ? { ...a, isApproved: true, approvedAt: new Date().toISOString(), notes: '' }
          : a
      );
      const allApproved = updatedApprovals.every((a) => a.isApproved);
      const allGatesDone = prev.gates.every((g) => g.isComplete);
      const newState: PlanLockState = allApproved && allGatesDone && prev.state === 'PENDING'
        ? 'LOCKED'
        : prev.state;
      return {
        ...prev,
        approvals: updatedApprovals,
        state: newState,
        lockedAt: newState === 'LOCKED' ? new Date().toISOString() : prev.lockedAt,
        lockedBy: newState === 'LOCKED' ? 'Collin S.' : prev.lockedBy,
      };
    });
  }

  function handleGateToggle(gateId: string, isComplete: boolean) {
    setPlan((prev) => {
      const updatedGates = prev.gates.map((g): PlanGate =>
        g.id === gateId ? { ...g, isComplete } : g
      );
      const allGatesDone = updatedGates.every((g) => g.isComplete);
      const allApproved = prev.approvals.every((a) => a.isApproved);
      const newState: PlanLockState = allGatesDone && allApproved && prev.state === 'PENDING'
        ? 'LOCKED'
        : prev.state;
      return {
        ...prev,
        gates: updatedGates,
        state: newState,
        lockedAt: newState === 'LOCKED' ? new Date().toISOString() : prev.lockedAt,
        lockedBy: newState === 'LOCKED' ? 'Collin S.' : prev.lockedBy,
      };
    });
  }

  function handleAmendmentSubmit(values: { reason: string; changesSummary: string }) {
    const newAmendment: PlanAmendment = {
      id: `amd_${Date.now()}`,
      requestedBy: 'Collin S.',
      requestedAt: new Date().toISOString(),
      reason: values.reason,
      changesSummary: values.changesSummary,
      status: 'pending',
      resolvedAt: null,
    };
    setPlan((prev) => ({
      ...prev,
      state: 'AMENDED' as PlanLockState,
      amendments: [newAmendment, ...prev.amendments],
    }));
    setAmendmentDialogOpen(false);
  }

  // ── Derived ───────────────────────────────────────────────────────────────

  const approvalEntries = plan.approvals.map((a) => ({
    department: a.department,
    isApproved: a.isApproved,
  }));

  const canSubmit = plan.state === 'DRAFT';
  const canAmend = plan.state === 'LOCKED';
  const isLocked = plan.state === 'LOCKED';

  return (
    <div className="flex h-[calc(100vh-57px)] overflow-hidden">
      {/* ── Left sidebar ────────────────────────────────────────────────── */}
      <div className="w-[280px] shrink-0 border-r border-[var(--border)] flex flex-col overflow-hidden">
        <div className="px-3 py-3 border-b border-[var(--border)] shrink-0 space-y-2">
          <div>
            <h2 className="text-sm font-semibold text-[var(--foreground)]">Plan Lock</h2>
            <p className="text-xs text-[var(--muted-foreground)]">{allRows.length} properties</p>
          </div>
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--muted-foreground)] pointer-events-none" />
            <Input
              placeholder="Search..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 h-8 text-xs"
            />
          </div>
        </div>
        <div className="flex-1 overflow-auto p-2 space-y-1">
          {filteredRows.map((row) => (
            <PropertyItem
              key={row.propertyId}
              row={row}
              isSelected={row.propertyId === propertyId}
              onClick={() => router.push(`/dashboard/planlock/${row.propertyId}`)}
            />
          ))}
        </div>
      </div>

      {/* ── Main content ────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-auto min-w-0">
        <div className="max-w-4xl mx-auto px-6 py-6 space-y-6">
          {/* Breadcrumb */}
          <button
            onClick={() => router.push('/dashboard/planlock')}
            className="flex items-center gap-1 text-xs text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Plan Lock
          </button>

          {/* Header */}
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <h1 className="font-display text-xl font-semibold text-[var(--foreground)] truncate">
                {plan.propertyName}
              </h1>
              <p className="text-sm text-[var(--muted-foreground)] mt-0.5">
                Annual Business Plan &middot; 2025
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {canSubmit && (
                <Button size="sm" className="gap-1.5" onClick={() => setSubmitDialog(true)}>
                  <Send className="h-3.5 w-3.5" />
                  Submit for Approval
                </Button>
              )}
              {canAmend && (
                <Button size="sm" variant="outline" className="gap-1.5" onClick={() => setAmendmentDialogOpen(true)}>
                  <FileEdit className="h-3.5 w-3.5" />
                  Request Amendment
                </Button>
              )}
              {plan.state === 'AMENDED' && (
                <Button size="sm" variant="outline" className="gap-1.5" onClick={() => setAmendmentDialogOpen(true)}>
                  <FileEdit className="h-3.5 w-3.5" />
                  New Amendment
                </Button>
              )}
            </div>
          </div>

          {/* Signoff banner */}
          <SignoffBanner
            state={plan.state}
            lockedAt={plan.lockedAt ?? undefined}
            lockedBy={plan.lockedBy ?? undefined}
            approvals={approvalEntries}
          />

          {/* Tabs */}
          <Tabs defaultValue="gates">
            <TabsList>
              <TabsTrigger value="gates" className="gap-1.5">
                <Lock className="h-3.5 w-3.5" />
                Gates
                {plan.gates.filter((g) => !g.isComplete).length > 0 && (
                  <Badge variant="secondary" className="text-[10px] ml-1 px-1.5">
                    {plan.gates.filter((g) => !g.isComplete).length}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="approvals" className="gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Approvals
                {plan.approvals.filter((a) => !a.isApproved).length > 0 && (
                  <Badge variant="secondary" className="text-[10px] ml-1 px-1.5">
                    {plan.approvals.filter((a) => !a.isApproved).length}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="budget">Budget</TabsTrigger>
              <TabsTrigger value="amendments" className="gap-1.5">
                <History className="h-3.5 w-3.5" />
                Amendments
                {plan.amendments.length > 0 && (
                  <Badge variant="secondary" className="text-[10px] ml-1 px-1.5">
                    {plan.amendments.length}
                  </Badge>
                )}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="gates" className="mt-4">
              <GateChecklist
                gates={plan.gates}
                onToggle={plan.state !== 'LOCKED' ? handleGateToggle : undefined}
                readonly={isLocked}
              />
            </TabsContent>

            <TabsContent value="approvals" className="mt-4">
              <ApprovalCards
                approvals={plan.approvals}
                onApprove={plan.state === 'PENDING' ? handleApprove : undefined}
                currentDepartment="Finance"
                readonly={isLocked}
              />
            </TabsContent>

            <TabsContent value="budget" className="mt-4">
              <BudgetView budget={plan.budget} state={plan.state} />
            </TabsContent>

            <TabsContent value="amendments" className="mt-4">
              <div className="space-y-3">
                {plan.amendments.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-10 text-center rounded-lg border border-dashed border-[var(--border)]">
                    <History className="h-6 w-6 text-[var(--muted-foreground)] mb-2" />
                    <p className="text-sm font-medium text-[var(--foreground)]">No amendments</p>
                    <p className="text-xs text-[var(--muted-foreground)] mt-1">
                      Amendment history will appear here
                    </p>
                  </div>
                ) : (
                  plan.amendments.map((a) => (
                    <AmendmentRow key={a.id} amendment={a} />
                  ))
                )}

                {plan.state === 'LOCKED' && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1.5 mt-2"
                    onClick={() => setAmendmentDialogOpen(true)}
                  >
                    <FileEdit className="h-3.5 w-3.5" />
                    Request Amendment
                  </Button>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* ── Dialogs ──────────────────────────────────────────────────────── */}
      <ConfirmDialog
        open={submitDialog}
        onOpenChange={setSubmitDialog}
        title="Submit for Approval"
        description={`Submit the business plan for "${plan.propertyName}" for department approval? All gates must be cleared and approvals obtained before the plan can be locked.`}
        confirmLabel="Submit for Approval"
        onConfirm={handleSubmitForApproval}
      />

      <AmendmentDialog
        open={amendmentDialogOpen}
        onOpenChange={setAmendmentDialogOpen}
        onSubmit={handleAmendmentSubmit}
      />
    </div>
  );
}
