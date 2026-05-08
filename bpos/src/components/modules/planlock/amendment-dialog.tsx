'use client';

import * as React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

// ── Types ───────────────────────────────────────────────────────────────────

export interface AmendmentFormValues {
  reason: string;
  changesSummary: string;
}

interface AmendmentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: AmendmentFormValues) => void;
}

// ── Component ────────────────────────────────────────────────────────────────

export function AmendmentDialog({
  open,
  onOpenChange,
  onSubmit,
}: AmendmentDialogProps) {
  const [reason, setReason] = React.useState('');
  const [changesSummary, setChangesSummary] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!reason.trim() || !changesSummary.trim()) return;
    setSubmitting(true);
    // Simulate async
    setTimeout(() => {
      onSubmit({ reason: reason.trim(), changesSummary: changesSummary.trim() });
      setReason('');
      setChangesSummary('');
      setSubmitting(false);
      onOpenChange(false);
    }, 300);
  }

  function handleClose() {
    if (!submitting) {
      setReason('');
      setChangesSummary('');
      onOpenChange(false);
    }
  }

  const isValid = reason.trim().length > 0 && changesSummary.trim().length > 0;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Request Amendment</DialogTitle>
          <DialogDescription>
            Submitting an amendment will unlock this plan for changes. All approvers will need to
            re-approve after changes are made.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          <div className="space-y-1.5">
            <Label htmlFor="reason" className="text-sm font-medium">
              Reason for Amendment
              <span className="text-[#e8504a] ml-0.5">*</span>
            </Label>
            <textarea
              id="reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Describe why this plan needs to be amended..."
              rows={3}
              className={cn(
                'w-full resize-none rounded-md border border-[var(--border)] bg-[var(--input)]',
                'px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)]',
                'focus:outline-none focus:ring-1 focus:ring-[var(--ring)] transition-colors'
              )}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="changes" className="text-sm font-medium">
              Summary of Changes
              <span className="text-[#e8504a] ml-0.5">*</span>
            </Label>
            <textarea
              id="changes"
              value={changesSummary}
              onChange={(e) => setChangesSummary(e.target.value)}
              placeholder="List the specific budget lines, figures, or terms being changed..."
              rows={4}
              className={cn(
                'w-full resize-none rounded-md border border-[var(--border)] bg-[var(--input)]',
                'px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)]',
                'focus:outline-none focus:ring-1 focus:ring-[var(--ring)] transition-colors'
              )}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleClose}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={!isValid || submitting}>
              {submitting ? 'Submitting...' : 'Submit Amendment Request'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
