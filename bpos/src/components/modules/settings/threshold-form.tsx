'use client';

import * as React from 'react';
import { Save, RotateCcw, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import type { AlertThresholds } from '@/lib/seed-data';

// ── Types ─────────────────────────────────────────────────────────────────────

interface ThresholdFieldConfig {
  key: keyof AlertThresholds;
  label: string;
  description: string;
  unit: '%' | 'months';
  min: number;
  max: number;
  step: number;
  higherIsBetter: boolean;
}

// ── Field definitions ─────────────────────────────────────────────────────────

const THRESHOLD_FIELDS: ThresholdFieldConfig[] = [
  {
    key: 'noiMissThresholdPct',
    label: 'NOI Miss Threshold',
    description: 'Trigger alert when actual NOI falls below budget by this percentage',
    unit: '%',
    min: 0,
    max: 50,
    step: 1,
    higherIsBetter: false,
  },
  {
    key: 'minOccupancyPct',
    label: 'Minimum Occupancy',
    description: 'Alert when any property occupancy drops below this percentage',
    unit: '%',
    min: 50,
    max: 100,
    step: 1,
    higherIsBetter: true,
  },
  {
    key: 'expensePaceThresholdPct',
    label: 'Expense Pace Threshold',
    description: 'Alert when YTD expenses exceed the budget pace by this percentage',
    unit: '%',
    min: 100,
    max: 200,
    step: 5,
    higherIsBetter: false,
  },
  {
    key: 'capexHitThresholdPct',
    label: 'CapEx Hit Threshold',
    description: 'Alert when a CapEx project spend reaches this percentage of its budget',
    unit: '%',
    min: 50,
    max: 200,
    step: 5,
    higherIsBetter: false,
  },
  {
    key: 'unitRentBelowMarketPct',
    label: 'Unit Rent Below Market',
    description: 'Alert when a unit is leased at more than this percentage below market rate',
    unit: '%',
    min: 0,
    max: 50,
    step: 1,
    higherIsBetter: false,
  },
  {
    key: 'minCollectionsPct',
    label: 'Minimum Collections',
    description: 'Alert when rent collections fall below this percentage of scheduled rents',
    unit: '%',
    min: 50,
    max: 100,
    step: 1,
    higherIsBetter: true,
  },
  {
    key: 'cashFlowNegativeMonths',
    label: 'Cash Flow Negative Months',
    description: 'Alert when a property has negative cash flow for this many consecutive months',
    unit: 'months',
    min: 1,
    max: 12,
    step: 1,
    higherIsBetter: false,
  },
];

// ── Numeric field ─────────────────────────────────────────────────────────────

interface ThresholdFieldProps {
  config: ThresholdFieldConfig;
  value: number;
  onChange: (value: number) => void;
  hasError: boolean;
}

function ThresholdField({ config, value, onChange, hasError }: ThresholdFieldProps) {
  const [raw, setRaw] = React.useState(() => String(value));
  const [focused, setFocused] = React.useState(false);

  // Sync when value changes externally (e.g. reset)
  React.useEffect(() => {
    if (!focused) {
      setRaw(String(value));
    }
  }, [value, focused]);

  function handleBlur() {
    setFocused(false);
    const parsed = parseFloat(raw);
    const clamped = isNaN(parsed)
      ? config.min
      : Math.min(config.max, Math.max(config.min, parsed));
    setRaw(String(clamped));
    onChange(clamped);
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={config.key} className="text-sm font-medium text-[#e8eaed]">
          {config.label}
        </Label>
        <span className="text-[10px] text-[#555c66] uppercase tracking-wider">
          {config.unit}
        </span>
      </div>
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Input
            id={config.key}
            type="number"
            value={raw}
            min={config.min}
            max={config.max}
            step={config.step}
            onFocus={() => setFocused(true)}
            onBlur={handleBlur}
            onChange={(e) => setRaw(e.target.value)}
            aria-invalid={hasError}
            aria-describedby={`${config.key}-desc`}
            className={cn(
              'pr-10 tabular-nums',
              hasError && 'border-[#e8504a] focus-visible:ring-[#e8504a]'
            )}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[#8c939e]"
          >
            {config.unit}
          </span>
        </div>
        <span
          className={cn(
            'w-2 h-2 rounded-full shrink-0',
            config.higherIsBetter ? 'bg-[#22c97a]' : 'bg-[#f5a623]'
          )}
          title={config.higherIsBetter ? 'Higher is better' : 'Lower is better'}
        />
      </div>
      <p
        id={`${config.key}-desc`}
        className="flex items-start gap-1.5 text-[11px] text-[#8c939e]"
      >
        <Info className="h-3 w-3 mt-0.5 shrink-0 text-[#555c66]" aria-hidden="true" />
        {config.description}
      </p>
      {hasError && (
        <p className="text-xs text-[#e8504a]">
          Value must be between {config.min} and {config.max}
        </p>
      )}
    </div>
  );
}

// ── Main form ─────────────────────────────────────────────────────────────────

interface ThresholdFormProps {
  initialValues: AlertThresholds;
}

export function ThresholdForm({ initialValues }: ThresholdFormProps) {
  const [values, setValues] = React.useState<AlertThresholds>(initialValues);
  const [errors, setErrors] = React.useState<Partial<Record<keyof AlertThresholds, boolean>>>({});
  const [saved, setSaved] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);

  function setField(key: keyof AlertThresholds, value: number) {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: false }));
  }

  function validateAll(): boolean {
    const newErrors: Partial<Record<keyof AlertThresholds, boolean>> = {};
    let isValid = true;
    for (const field of THRESHOLD_FIELDS) {
      const v = values[field.key];
      if (v < field.min || v > field.max || isNaN(v)) {
        newErrors[field.key] = true;
        isValid = false;
      }
    }
    setErrors(newErrors);
    return isValid;
  }

  function handleSave() {
    if (!validateAll()) return;
    setIsSaving(true);
    // Simulate async save
    setTimeout(() => {
      setIsSaving(false);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    }, 500);
  }

  function handleReset() {
    setValues(initialValues);
    setErrors({});
    setSaved(false);
  }

  const hasChanges = THRESHOLD_FIELDS.some(
    (f) => values[f.key] !== initialValues[f.key]
  );

  return (
    <div className="space-y-6 max-w-2xl">
      {/* NOI & Occupancy */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold text-[#8c939e] uppercase tracking-wider">
            Revenue & Occupancy
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-5 sm:grid-cols-2">
          {THRESHOLD_FIELDS.filter((f) =>
            ['noiMissThresholdPct', 'minOccupancyPct', 'minCollectionsPct'].includes(f.key)
          ).map((field) => (
            <ThresholdField
              key={field.key}
              config={field}
              value={values[field.key]}
              onChange={(v) => setField(field.key, v)}
              hasError={Boolean(errors[field.key])}
            />
          ))}
        </CardContent>
      </Card>

      {/* Expenses & CapEx */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold text-[#8c939e] uppercase tracking-wider">
            Expenses & CapEx
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-5 sm:grid-cols-2">
          {THRESHOLD_FIELDS.filter((f) =>
            ['expensePaceThresholdPct', 'capexHitThresholdPct'].includes(f.key)
          ).map((field) => (
            <ThresholdField
              key={field.key}
              config={field}
              value={values[field.key]}
              onChange={(v) => setField(field.key, v)}
              hasError={Boolean(errors[field.key])}
            />
          ))}
        </CardContent>
      </Card>

      {/* Rent & Cash Flow */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold text-[#8c939e] uppercase tracking-wider">
            Rent & Cash Flow
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-5 sm:grid-cols-2">
          {THRESHOLD_FIELDS.filter((f) =>
            ['unitRentBelowMarketPct', 'cashFlowNegativeMonths'].includes(f.key)
          ).map((field) => (
            <ThresholdField
              key={field.key}
              config={field}
              value={values[field.key]}
              onChange={(v) => setField(field.key, v)}
              hasError={Boolean(errors[field.key])}
            />
          ))}
        </CardContent>
      </Card>

      {/* Action bar */}
      <div className="flex items-center gap-3">
        <Button
          onClick={handleSave}
          disabled={isSaving || (!hasChanges && !saved)}
          className="gap-2"
        >
          {isSaving ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
              Saving…
            </>
          ) : (
            <>
              <Save className="h-4 w-4" />
              Save Thresholds
            </>
          )}
        </Button>
        {hasChanges && (
          <Button
            variant="ghost"
            onClick={handleReset}
            disabled={isSaving}
            className="gap-2 text-[#8c939e]"
          >
            <RotateCcw className="h-4 w-4" />
            Reset
          </Button>
        )}
        {saved && (
          <span className="text-sm text-[#22c97a] flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-[#22c97a]" aria-hidden="true" />
            Thresholds saved
          </span>
        )}
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 text-[11px] text-[#8c939e]">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#22c97a]" aria-hidden="true" />
          Higher value is better
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#f5a623]" aria-hidden="true" />
          Lower value is better
        </span>
      </div>
    </div>
  );
}
