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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { CapExItemStatus } from '@/lib/seed-data';

// ── Types ───────────────────────────────────────────────────────────────────

export interface UnitTurnFormValues {
  unitNumber: string;
  scope: string;
  budget: number;
  status: CapExItemStatus;
  startDate: string | null;
  completeDate: string | null;
  vendor: string;
}

interface UnitTurnFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: UnitTurnFormValues) => void;
  initial?: Partial<UnitTurnFormValues>;
  mode?: 'add' | 'edit';
}

const SCOPES = [
  'Full Rehab (flooring, paint, fixtures, appliances)',
  'Paint & Flooring Only',
  'Kitchen & Bath Update',
  'Appliance Replacement',
  'Flooring Only',
  'Deep Clean & Touch-Up',
  'Custom',
];

const VENDORS = [
  'ProRehab LLC',
  'Apex Contractors',
  'Summit Builders',
  'First Class Finish',
  'Reliable Works',
];

// ── Component ────────────────────────────────────────────────────────────────

export function UnitTurnForm({
  open,
  onOpenChange,
  onSubmit,
  initial,
  mode = 'add',
}: UnitTurnFormProps) {
  const [unitNumber, setUnitNumber] = React.useState(initial?.unitNumber ?? '');
  const [scope, setScope] = React.useState(initial?.scope ?? SCOPES[0]);
  const [budget, setBudget] = React.useState(String(initial?.budget ?? ''));
  const [status, setStatus] = React.useState<CapExItemStatus>(initial?.status ?? 'planned');
  const [vendor, setVendor] = React.useState(initial?.vendor ?? VENDORS[0]);
  const [startDate, setStartDate] = React.useState(initial?.startDate ?? '');
  const [submitting, setSubmitting] = React.useState(false);

  const isValid = unitNumber.trim() && scope && budget && Number(budget) > 0;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isValid) return;
    setSubmitting(true);
    setTimeout(() => {
      onSubmit({
        unitNumber: unitNumber.trim(),
        scope,
        budget: Number(budget),
        status,
        vendor,
        startDate: startDate || null,
        completeDate: status === 'complete' ? new Date().toISOString().split('T')[0] : null,
      });
      setSubmitting(false);
      onOpenChange(false);
    }, 200);
  }

  function handleClose() {
    if (!submitting) onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{mode === 'add' ? 'Add Unit Turn' : 'Edit Unit Turn'}</DialogTitle>
          <DialogDescription>
            Enter the details for this unit turn project.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="unitNumber" className="text-sm">
                Unit Number <span className="text-[#e8504a]">*</span>
              </Label>
              <Input
                id="unitNumber"
                value={unitNumber}
                onChange={(e) => setUnitNumber(e.target.value)}
                placeholder="e.g. 204"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="budget" className="text-sm">
                Budget ($) <span className="text-[#e8504a]">*</span>
              </Label>
              <Input
                id="budget"
                type="number"
                min="0"
                step="100"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                placeholder="e.g. 8500"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="scope" className="text-sm">
              Scope <span className="text-[#e8504a]">*</span>
            </Label>
            <Select value={scope} onValueChange={setScope}>
              <SelectTrigger id="scope">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SCOPES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="vendor" className="text-sm">Vendor</Label>
              <Select value={vendor} onValueChange={setVendor}>
                <SelectTrigger id="vendor">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {VENDORS.map((v) => (
                    <SelectItem key={v} value={v}>
                      {v}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="status" className="text-sm">Status</Label>
              <Select value={status} onValueChange={(v) => setStatus(v as CapExItemStatus)}>
                <SelectTrigger id="status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="planned">Planned</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="complete">Complete</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="startDate" className="text-sm">Start Date</Label>
            <Input
              id="startDate"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" size="sm" onClick={handleClose} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={!isValid || submitting}>
              {submitting ? 'Saving...' : mode === 'add' ? 'Add Turn' : 'Save Changes'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
