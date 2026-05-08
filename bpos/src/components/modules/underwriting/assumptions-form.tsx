'use client';

import * as React from 'react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { CurrencyInput } from '@/components/shared/currency-input';
import type { UnderwritingAssumptions } from '@/lib/seed-data';

// ── Types ──────────────────────────────────────────────────────────────────────

interface AssumptionsFormProps {
  assumptions: UnderwritingAssumptions;
  onChange: (updated: UnderwritingAssumptions) => void;
  disabled?: boolean;
}

// ── Field row ──────────────────────────────────────────────────────────────────

function FieldRow({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid grid-cols-2 items-start gap-4">
      <div>
        <Label className="text-sm font-medium text-[var(--foreground)]">{label}</Label>
        {hint && <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">{hint}</p>}
      </div>
      <div>{children}</div>
    </div>
  );
}

// ── Section divider ────────────────────────────────────────────────────────────

function Section({ title }: { title: string }) {
  return (
    <div className="pt-4 first:pt-0">
      <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-[var(--muted-foreground)]">
        {title}
      </p>
    </div>
  );
}

function PctInput({
  value,
  onChange,
  disabled,
  step = '0.1',
}: {
  value: number;
  onChange: (v: number) => void;
  disabled?: boolean;
  step?: string;
}) {
  return (
    <div className="relative">
      <Input
        type="number"
        value={value}
        step={step}
        min={0}
        disabled={disabled}
        onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
        className="pr-8 font-mono text-right tabular-nums"
      />
      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[var(--muted-foreground)] pointer-events-none">
        %
      </span>
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────────

export function AssumptionsForm({
  assumptions,
  onChange,
  disabled = false,
}: AssumptionsFormProps) {
  function set<K extends keyof UnderwritingAssumptions>(
    key: K,
    value: UnderwritingAssumptions[K]
  ) {
    onChange({ ...assumptions, [key]: value });
  }

  return (
    <div className="space-y-3 divide-y divide-[var(--border)]">
      {/* Acquisition */}
      <div className="space-y-3">
        <Section title="Acquisition" />
        <FieldRow label="Purchase Price">
          <CurrencyInput
            value={assumptions.purchasePrice}
            onChange={(v) => set('purchasePrice', v)}
            disabled={disabled}
          />
        </FieldRow>
        <FieldRow label="Rehab / Renovation Budget">
          <CurrencyInput
            value={assumptions.rehabBudget}
            onChange={(v) => set('rehabBudget', v)}
            disabled={disabled}
          />
        </FieldRow>
        <FieldRow label="Closing Costs">
          <CurrencyInput
            value={assumptions.closingCosts}
            onChange={(v) => set('closingCosts', v)}
            disabled={disabled}
          />
        </FieldRow>
      </div>

      {/* Income */}
      <div className="space-y-3 pt-4">
        <Section title="Income Assumptions" />
        <FieldRow label="Gross Rent (Monthly)" hint="Total scheduled rent across all units">
          <CurrencyInput
            value={assumptions.grossRentMonthly}
            onChange={(v) => set('grossRentMonthly', v)}
            disabled={disabled}
          />
        </FieldRow>
        <FieldRow label="Vacancy Rate" hint="Expected vacancy % of gross potential rent">
          <PctInput
            value={assumptions.vacancyRate}
            onChange={(v) => set('vacancyRate', v)}
            disabled={disabled}
          />
        </FieldRow>
        <FieldRow label="Annual Rent Growth">
          <PctInput
            value={assumptions.annualRentGrowth}
            onChange={(v) => set('annualRentGrowth', v)}
            disabled={disabled}
          />
        </FieldRow>
      </div>

      {/* Expenses */}
      <div className="space-y-3 pt-4">
        <Section title="Expense Assumptions" />
        <FieldRow label="Operating Expense Ratio" hint="% of effective gross revenue">
          <PctInput
            value={assumptions.operatingExpenseRatio}
            onChange={(v) => set('operatingExpenseRatio', v)}
            disabled={disabled}
          />
        </FieldRow>
        <FieldRow label="Annual Expense Growth">
          <PctInput
            value={assumptions.annualExpenseGrowth}
            onChange={(v) => set('annualExpenseGrowth', v)}
            disabled={disabled}
          />
        </FieldRow>
      </div>

      {/* Exit */}
      <div className="space-y-3 pt-4">
        <Section title="Exit Assumptions" />
        <FieldRow label="Exit Cap Rate">
          <PctInput
            value={assumptions.exitCapRate}
            onChange={(v) => set('exitCapRate', v)}
            disabled={disabled}
          />
        </FieldRow>
        <FieldRow label="Hold Period (Years)">
          <Input
            type="number"
            value={assumptions.holdPeriodYears}
            min={1}
            max={30}
            disabled={disabled}
            onChange={(e) => set('holdPeriodYears', parseInt(e.target.value) || 5)}
            className="font-mono text-right tabular-nums"
          />
        </FieldRow>
      </div>

      {/* Financing */}
      <div className="space-y-3 pt-4">
        <Section title="Financing" />
        <FieldRow label="Loan Amount">
          <CurrencyInput
            value={assumptions.loanAmount}
            onChange={(v) => set('loanAmount', v)}
            disabled={disabled}
          />
        </FieldRow>
        <FieldRow label="Interest Rate">
          <PctInput
            value={assumptions.interestRate}
            onChange={(v) => set('interestRate', v)}
            step="0.01"
            disabled={disabled}
          />
        </FieldRow>
        <FieldRow label="Amortization (Years)">
          <Input
            type="number"
            value={assumptions.amortizationYears}
            min={1}
            max={40}
            disabled={disabled}
            onChange={(e) => set('amortizationYears', parseInt(e.target.value) || 30)}
            className="font-mono text-right tabular-nums"
          />
        </FieldRow>
      </div>
    </div>
  );
}
