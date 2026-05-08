'use client';

import * as React from 'react';
import { Plus, CheckCircle2, User, Calendar, FileText } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { CapExSignOff } from '@/lib/seed-data';

// ── Types ───────────────────────────────────────────────────────────────────

interface SignoffListProps {
  signOffs: CapExSignOff[];
  onAdd?: (signOff: Omit<CapExSignOff, 'id'>) => void;
  className?: string;
}

// ── Helpers ─────────────────────────────────────────────────────────────────

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

// ── Add sign-off dialog ───────────────────────────────────────────────────────

interface AddSignoffDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: Omit<CapExSignOff, 'id'>) => void;
}

function AddSignoffDialog({ open, onOpenChange, onSubmit }: AddSignoffDialogProps) {
  const [department, setDepartment] = React.useState('');
  const [signerName, setSignerName] = React.useState('');
  const [notes, setNotes] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);

  const isValid = department.trim() && signerName.trim();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isValid) return;
    setSubmitting(true);
    setTimeout(() => {
      onSubmit({
        department: department.trim(),
        signerName: signerName.trim(),
        notes: notes.trim(),
        signedAt: new Date().toISOString(),
      });
      setDepartment('');
      setSignerName('');
      setNotes('');
      setSubmitting(false);
      onOpenChange(false);
    }, 200);
  }

  function handleClose() {
    if (!submitting) onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Add Sign-off</DialogTitle>
          <DialogDescription>
            Record a sign-off from a department or stakeholder.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          <div className="space-y-1.5">
            <Label htmlFor="sodept" className="text-sm">
              Department <span className="text-[#e8504a]">*</span>
            </Label>
            <Input
              id="sodept"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder="e.g. Construction Mgr"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="sosigner" className="text-sm">
              Signer Name <span className="text-[#e8504a]">*</span>
            </Label>
            <Input
              id="sosigner"
              value={signerName}
              onChange={(e) => setSignerName(e.target.value)}
              placeholder="e.g. Mike T."
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="sonotes" className="text-sm">Notes</Label>
            <textarea
              id="sonotes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional notes..."
              rows={2}
              className={cn(
                'w-full resize-none rounded-md border border-[var(--border)] bg-[var(--input)]',
                'px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted-foreground)]',
                'focus:outline-none focus:ring-1 focus:ring-[var(--ring)] transition-colors'
              )}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" size="sm" onClick={handleClose} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={!isValid || submitting}>
              {submitting ? 'Saving...' : 'Add Sign-off'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export function SignoffList({ signOffs, onAdd, className }: SignoffListProps) {
  const [dialogOpen, setDialogOpen] = React.useState(false);

  return (
    <div className={cn('space-y-3', className)}>
      <div className="flex items-center justify-between">
        <p className="text-xs text-[var(--muted-foreground)]">
          {signOffs.length} sign-off{signOffs.length !== 1 ? 's' : ''} recorded
        </p>
        {onAdd && (
          <Button size="sm" variant="outline" className="gap-1.5 h-8 text-xs" onClick={() => setDialogOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            Add Sign-off
          </Button>
        )}
      </div>

      {signOffs.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 text-center rounded-lg border border-dashed border-[var(--border)]">
          <CheckCircle2 className="h-6 w-6 text-[var(--muted-foreground)] mb-2" />
          <p className="text-sm font-medium text-[var(--foreground)]">No sign-offs yet</p>
          <p className="text-xs text-[var(--muted-foreground)] mt-1">Sign-offs will appear here once added</p>
        </div>
      ) : (
        <div className="space-y-2">
          {signOffs.map((so) => (
            <div
              key={so.id}
              className="flex items-start gap-3 rounded-lg border border-[#22c97a]/20 bg-[#22c97a]/5 p-3"
            >
              <CheckCircle2 className="h-4 w-4 text-[#22c97a] shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-[var(--foreground)]">
                      {so.department}
                    </span>
                    <div className="flex items-center gap-1 text-xs text-[var(--muted-foreground)]">
                      <User className="h-3 w-3" />
                      <span>{so.signerName}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-[var(--muted-foreground)]">
                    <Calendar className="h-3 w-3" />
                    <span className="tabular-nums">{formatDate(so.signedAt)}</span>
                  </div>
                </div>
                {so.notes && (
                  <div className="flex items-start gap-1.5">
                    <FileText className="h-3 w-3 text-[var(--muted-foreground)] mt-0.5 shrink-0" />
                    <p className="text-xs text-[var(--muted-foreground)] leading-relaxed">
                      {so.notes}
                    </p>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {onAdd && (
        <AddSignoffDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          onSubmit={(values) => {
            onAdd(values);
            setDialogOpen(false);
          }}
        />
      )}
    </div>
  );
}
