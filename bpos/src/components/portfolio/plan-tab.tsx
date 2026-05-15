'use client';

import * as React from 'react';
import { FileText, Lock, CheckCircle2, Circle, Clock } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { generatePlanLock, type PlanLockState } from '@/lib/seed-data';

// ── Types ─────────────────────────────────────────────────────────────────────

interface PlanTabProps {
  propertyId: number;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatDate(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

const STATE_CONFIG: Record<
  PlanLockState,
  { label: string; variant: 'success' | 'warning' | 'info' | 'outline'; icon: React.ElementType }
> = {
  DRAFT: { label: 'Draft', variant: 'warning', icon: FileText },
  PENDING: { label: 'Pending Review', variant: 'info', icon: Clock },
  LOCKED: { label: 'Locked', variant: 'success', icon: Lock },
  AMENDED: { label: 'Amendment Pending', variant: 'warning', icon: FileText },
};

// ── Component ─────────────────────────────────────────────────────────────────

export function PlanTab({ propertyId }: PlanTabProps) {
  const planData = React.useMemo(() => generatePlanLock(propertyId), [propertyId]);
  const stateConfig = STATE_CONFIG[planData.state];
  const StateIcon = stateConfig.icon;

  const approvedCount = planData.approvals.filter((a) => a.isApproved).length;
  const totalApprovals = planData.approvals.length;
  const gatesComplete = planData.gates.filter((g) => g.isComplete).length;
  const totalGates = planData.gates.length;

  return (
    <div className="space-y-6">
      {/* Plan status card */}
      <Card>
        <CardHeader className="pb-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="rounded-lg p-2.5 bg-[var(--primary)]/10">
                <StateIcon className="h-5 w-5 text-[var(--primary)]" />
              </div>
              <div>
                <CardTitle className="text-base">Business Plan</CardTitle>
                <p className="text-xs text-[var(--muted-foreground)] mt-0.5">
                  Annual operating plan and budget lock status
                </p>
              </div>
            </div>
            <Badge variant={stateConfig.variant} className="text-xs font-semibold shrink-0">
              {stateConfig.label}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Key dates */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg bg-[var(--muted)]/40 p-3">
              <p className="text-[10px] font-medium uppercase tracking-wider text-[var(--muted-foreground)] mb-1">
                Submitted
              </p>
              <p className="text-sm font-medium text-[var(--foreground)] font-mono tabular-nums">
                {formatDate(planData.submittedAt)}
              </p>
            </div>
            <div className="rounded-lg bg-[var(--muted)]/40 p-3">
              <p className="text-[10px] font-medium uppercase tracking-wider text-[var(--muted-foreground)] mb-1">
                Locked
              </p>
              <p className="text-sm font-medium text-[var(--foreground)] font-mono tabular-nums">
                {planData.lockedAt ? formatDate(planData.lockedAt) : '—'}
              </p>
            </div>
          </div>

          {/* Approval progress bar */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-[var(--foreground)]">Approval Progress</span>
              <span className="text-xs font-mono text-[var(--muted-foreground)] tabular-nums">
                {approvedCount} / {totalApprovals}
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[var(--muted)]">
              <div
                className="h-1.5 rounded-full bg-[var(--primary)] transition-all duration-500"
                style={{ width: `${totalApprovals > 0 ? (approvedCount / totalApprovals) * 100 : 0}%` }}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Approval gates */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">Approval Gates</CardTitle>
          <p className="text-xs text-[var(--muted-foreground)]">
            {gatesComplete} of {totalGates} gates complete
          </p>
        </CardHeader>
        <CardContent className="pb-5">
          <div className="space-y-2">
            {planData.gates.map((gate) => (
              <div
                key={gate.id}
                className={cn(
                  'flex items-start gap-3 rounded-lg px-3 py-2.5',
                  gate.isComplete ? 'bg-[#22c97a]/8' : 'bg-[var(--muted)]/30'
                )}
              >
                {gate.isComplete ? (
                  <CheckCircle2 className="h-4 w-4 text-[#22c97a] mt-0.5 shrink-0" />
                ) : (
                  <Circle className="h-4 w-4 text-[var(--muted-foreground)] mt-0.5 shrink-0" />
                )}
                <div>
                  <p
                    className={cn(
                      'text-xs font-medium',
                      gate.isComplete ? 'text-[var(--foreground)]' : 'text-[var(--muted-foreground)]'
                    )}
                  >
                    {gate.label}
                  </p>
                  <p className="text-[10px] text-[var(--muted-foreground)] mt-0.5 leading-relaxed">
                    {gate.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Approvals by department */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">Department Approvals</CardTitle>
        </CardHeader>
        <CardContent className="pb-5">
          <div className="space-y-2">
            {planData.approvals.map((approval) => (
              <div
                key={approval.id}
                className="flex items-center justify-between gap-3 rounded-lg bg-[var(--muted)]/20 px-3 py-2.5"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {approval.isApproved ? (
                    <CheckCircle2 className="h-4 w-4 text-[#22c97a] shrink-0" />
                  ) : (
                    <Clock className="h-4 w-4 text-[var(--muted-foreground)] shrink-0" />
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[var(--foreground)] truncate">
                      {approval.department}
                    </p>
                    <p className="text-[10px] text-[var(--muted-foreground)] truncate">
                      {approval.approverName}
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  {approval.isApproved ? (
                    <div>
                      <Badge variant="success" className="text-[10px] px-1.5 py-0">
                        Approved
                      </Badge>
                      {approval.approvedAt && (
                        <p className="text-[10px] text-[var(--muted-foreground)] mt-0.5 font-mono tabular-nums">
                          {formatDate(approval.approvedAt)}
                        </p>
                      )}
                    </div>
                  ) : (
                    <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                      Pending
                    </Badge>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Amendments (if any) */}
      {planData.amendments.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Amendments</CardTitle>
          </CardHeader>
          <CardContent className="pb-5">
            <div className="space-y-3">
              {planData.amendments.map((amd) => (
                <div
                  key={amd.id}
                  className="rounded-lg border border-[var(--border)] p-4 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-[var(--foreground)]">
                      Requested by {amd.requestedBy}
                    </p>
                    <Badge
                      variant={amd.status === 'approved' ? 'success' : 'warning'}
                      className="text-[10px] px-1.5 py-0 capitalize"
                    >
                      {amd.status}
                    </Badge>
                  </div>
                  <p className="text-xs text-[var(--muted-foreground)]">{amd.reason}</p>
                  <p className="text-xs text-[var(--foreground)]">{amd.changesSummary}</p>
                  <p className="text-[10px] text-[var(--muted-foreground)] font-mono tabular-nums">
                    {formatDate(amd.requestedAt)}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
