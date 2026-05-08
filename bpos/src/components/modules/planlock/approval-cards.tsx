'use client';

import * as React from 'react';
import { CheckCircle2, Clock, User } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import type { PlanApproval } from '@/lib/seed-data';

// ── Types ───────────────────────────────────────────────────────────────────

interface ApprovalCardsProps {
  approvals: PlanApproval[];
  onApprove?: (approvalId: string) => void;
  currentDepartment?: string;
  readonly?: boolean;
  className?: string;
}

// ── Helpers ─────────────────────────────────────────────────────────────────

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

// ── Component ────────────────────────────────────────────────────────────────

export function ApprovalCards({
  approvals,
  onApprove,
  currentDepartment,
  readonly = false,
  className,
}: ApprovalCardsProps) {
  const approvedCount = approvals.filter((a) => a.isApproved).length;

  return (
    <div className={cn('space-y-3', className)}>
      <div className="flex items-center justify-between mb-1">
        <p className="text-xs text-[var(--muted-foreground)]">
          {approvedCount} of {approvals.length} departments approved
        </p>
        {approvedCount === approvals.length && approvals.length > 0 && (
          <span className="text-xs font-medium text-[#22c97a]">All approved</span>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {approvals.map((approval) => {
          const isCurrentDept = currentDepartment === approval.department;
          const canApprove = !readonly && isCurrentDept && !approval.isApproved && onApprove;

          return (
            <div
              key={approval.id}
              className={cn(
                'rounded-lg border p-4 space-y-3 transition-colors',
                approval.isApproved
                  ? 'border-[#22c97a]/20 bg-[#22c97a]/5'
                  : 'border-[var(--border)] bg-[var(--card)]'
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-[var(--foreground)]">
                    {approval.department}
                  </p>
                  <div className="flex items-center gap-1.5 mt-1">
                    <User className="h-3 w-3 text-[var(--muted-foreground)]" />
                    <span className="text-xs text-[var(--muted-foreground)]">
                      {approval.approverName}
                    </span>
                  </div>
                </div>

                {approval.isApproved ? (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <CheckCircle2 className="h-4 w-4 text-[#22c97a]" />
                    <span className="text-xs font-medium text-[#22c97a]">Approved</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Clock className="h-4 w-4 text-[var(--muted-foreground)]" />
                    <span className="text-xs text-[var(--muted-foreground)]">Pending</span>
                  </div>
                )}
              </div>

              {approval.approvedAt && (
                <p className="text-xs text-[var(--muted-foreground)]">
                  Approved {formatDate(approval.approvedAt)}
                </p>
              )}

              {approval.notes && !approval.isApproved && (
                <p className="text-xs text-[var(--muted-foreground)] italic">
                  {approval.notes}
                </p>
              )}

              {canApprove && (
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full text-xs h-8"
                  onClick={() => onApprove(approval.id)}
                >
                  Approve as {approval.department}
                </Button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
