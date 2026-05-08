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

export interface ExteriorItemFormValues {
  category: string;
  description: string;
  budget: number;
  vendor: string;
  status: CapExItemStatus;
}

interface ExteriorItemFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: ExteriorItemFormValues) => void;
  initial?: Partial<ExteriorItemFormValues>;
  mode?: 'add' | 'edit';
}

const CATEGORIES = [
  'Roofing',
  'Parking',
  'Landscaping',
  'Fencing',
  'Signage',
  'Paint',
  'Gutters',
  'Foundation',
  'Windows & Doors',
  'Lighting',
  'Other',
];

const VENDORS = [
  'ProRehab LLC',
  'Apex Contractors',
  'Summit Builders',
  'First Class Finish',
  'Reliable Works',
];

// ── Component ────────────────────────────────────────────────────────────────

export function ExteriorItemForm({
  open,
  onOpenChange,
  onSubmit,
  initial,
  mode = 'add',
}: ExteriorItemFormProps) {
  const [category, setCategory] = React.useState(initial?.category ?? CATEGORIES[0]);
  const [description, setDescription] = React.useState(initial?.description ?? '');
  const [budget, setBudget] = React.useState(String(initial?.budget ?? ''));
  const [vendor, setVendor] = React.useState(initial?.vendor ?? VENDORS[0]);
  const [status, setStatus] = React.useState<CapExItemStatus>(initial?.status ?? 'planned');
  const [submitting, setSubmitting] = React.useState(false);

  const isValid = category && description.trim() && budget && Number(budget) > 0;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isValid) return;
    setSubmitting(true);
    setTimeout(() => {
      onSubmit({
        category,
        description: description.trim(),
        budget: Number(budget),
        vendor,
        status,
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
          <DialogTitle>{mode === 'add' ? 'Add Exterior Item' : 'Edit Exterior Item'}</DialogTitle>
          <DialogDescription>
            Enter the details for this exterior work item.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="category" className="text-sm">
                Category <span className="text-[#e8504a]">*</span>
              </Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger id="category">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="extBudget" className="text-sm">
                Budget ($) <span className="text-[#e8504a]">*</span>
              </Label>
              <Input
                id="extBudget"
                type="number"
                min="0"
                step="100"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                placeholder="e.g. 12000"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="extDesc" className="text-sm">
              Description <span className="text-[#e8504a]">*</span>
            </Label>
            <Input
              id="extDesc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the scope of work..."
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="extVendor" className="text-sm">Vendor</Label>
              <Select value={vendor} onValueChange={setVendor}>
                <SelectTrigger id="extVendor">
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
              <Label htmlFor="extStatus" className="text-sm">Status</Label>
              <Select value={status} onValueChange={(v) => setStatus(v as CapExItemStatus)}>
                <SelectTrigger id="extStatus">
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

          <DialogFooter>
            <Button type="button" variant="outline" size="sm" onClick={handleClose} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={!isValid || submitting}>
              {submitting ? 'Saving...' : mode === 'add' ? 'Add Item' : 'Save Changes'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
