'use client';

import * as React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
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
import { CurrencyInput } from '@/components/shared/currency-input';
import type { Property } from '@/lib/seed-data';

// ── Types ──────────────────────────────────────────────────────────────────────

export interface NewDealFormValues {
  name: string;
  propertyId: number | null;
  propertyAddress: string;
  city: string;
  state: string;
  units: number;
  askingPrice: number;
  type: string;
}

interface NewDealDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: NewDealFormValues) => void;
  properties: Property[];
}

// ── US States ──────────────────────────────────────────────────────────────────

const US_STATES = [
  'AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA',
  'HI','ID','IL','IN','IA','KS','KY','LA','ME','MD',
  'MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ',
  'NM','NY','NC','ND','OH','OK','OR','PA','RI','SC',
  'SD','TN','TX','UT','VT','VA','WA','WV','WI','WY',
];

const DEAL_TYPES = ['Multifamily', 'Mixed-Use', 'Commercial', 'Industrial', 'Retail'];

// ── Component ──────────────────────────────────────────────────────────────────

const EMPTY: NewDealFormValues = {
  name: '',
  propertyId: null,
  propertyAddress: '',
  city: '',
  state: 'TX',
  units: 0,
  askingPrice: 0,
  type: 'Multifamily',
};

export function NewDealDialog({
  open,
  onOpenChange,
  onSubmit,
  properties,
}: NewDealDialogProps) {
  const [values, setValues] = React.useState<NewDealFormValues>(EMPTY);
  const [errors, setErrors] = React.useState<Partial<Record<keyof NewDealFormValues, string>>>({});

  // Reset form when dialog opens
  React.useEffect(() => {
    if (open) {
      setValues(EMPTY);
      setErrors({});
    }
  }, [open]);

  function set<K extends keyof NewDealFormValues>(key: K, value: NewDealFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  function validate(): boolean {
    const next: typeof errors = {};
    if (!values.name.trim()) next.name = 'Deal name is required.';
    if (!values.propertyAddress.trim()) next.propertyAddress = 'Address is required.';
    if (!values.city.trim()) next.city = 'City is required.';
    if (values.units <= 0) next.units = 'Unit count must be greater than 0.';
    if (values.askingPrice <= 0) next.askingPrice = 'Asking price is required.';
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (validate()) {
      onSubmit(values);
    }
  }

  function handlePropertySelect(id: string) {
    if (id === 'new') {
      set('propertyId', null);
      return;
    }
    const propId = parseInt(id, 10);
    const prop = properties.find((p) => p.id === propId);
    if (prop) {
      set('propertyId', propId);
      set('propertyAddress', prop.address);
      set('city', prop.city);
      set('state', prop.state);
      set('units', prop.totalUnits);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Add New Deal</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-1">
          {/* Deal name */}
          <div className="space-y-1.5">
            <Label htmlFor="deal-name">Deal Name</Label>
            <Input
              id="deal-name"
              placeholder="e.g. Sunset Ridge Apartments"
              value={values.name}
              onChange={(e) => set('name', e.target.value)}
              autoFocus
            />
            {errors.name && (
              <p className="text-xs text-[#e8504a]">{errors.name}</p>
            )}
          </div>

          {/* Link to existing property */}
          <div className="space-y-1.5">
            <Label>Link to Existing Property (optional)</Label>
            <Select onValueChange={handlePropertySelect} defaultValue="new">
              <SelectTrigger>
                <SelectValue placeholder="Select property or enter manually" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="new">Enter manually</SelectItem>
                {properties.map((p) => (
                  <SelectItem key={p.id} value={String(p.id)}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Address */}
          <div className="space-y-1.5">
            <Label htmlFor="deal-address">Street Address</Label>
            <Input
              id="deal-address"
              placeholder="e.g. 2801 Commerce St"
              value={values.propertyAddress}
              onChange={(e) => set('propertyAddress', e.target.value)}
            />
            {errors.propertyAddress && (
              <p className="text-xs text-[#e8504a]">{errors.propertyAddress}</p>
            )}
          </div>

          {/* City / State */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="deal-city">City</Label>
              <Input
                id="deal-city"
                placeholder="Austin"
                value={values.city}
                onChange={(e) => set('city', e.target.value)}
              />
              {errors.city && (
                <p className="text-xs text-[#e8504a]">{errors.city}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label>State</Label>
              <Select value={values.state} onValueChange={(v) => set('state', v)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="max-h-52">
                  {US_STATES.map((s) => (
                    <SelectItem key={s} value={s}>{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Type / Units */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Asset Type</Label>
              <Select value={values.type} onValueChange={(v) => set('type', v)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DEAL_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>{t}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="deal-units">Unit Count</Label>
              <Input
                id="deal-units"
                type="number"
                min={1}
                placeholder="24"
                value={values.units || ''}
                onChange={(e) => set('units', parseInt(e.target.value) || 0)}
              />
              {errors.units && (
                <p className="text-xs text-[#e8504a]">{errors.units}</p>
              )}
            </div>
          </div>

          {/* Asking price */}
          <div className="space-y-1.5">
            <Label htmlFor="deal-price">Asking Price</Label>
            <CurrencyInput
              id="deal-price"
              value={values.askingPrice}
              onChange={(v) => set('askingPrice', v)}
              placeholder="$0"
            />
            {errors.askingPrice && (
              <p className="text-xs text-[#e8504a]">{errors.askingPrice}</p>
            )}
          </div>

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit">Create Deal</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
