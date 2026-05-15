'use client';

import * as React from 'react';
import { Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

// ── Static option lists ────────────────────────────────────────────────────────

const TIMEZONES = [
  { value: 'America/New_York', label: 'Eastern Time (ET)' },
  { value: 'America/Chicago', label: 'Central Time (CT)' },
  { value: 'America/Denver', label: 'Mountain Time (MT)' },
  { value: 'America/Los_Angeles', label: 'Pacific Time (PT)' },
  { value: 'America/Phoenix', label: 'Arizona (MST, no DST)' },
  { value: 'America/Anchorage', label: 'Alaska Time (AKT)' },
  { value: 'Pacific/Honolulu', label: 'Hawaii Time (HST)' },
  { value: 'UTC', label: 'UTC' },
];

const CURRENCIES = [
  { value: 'USD', label: 'USD — US Dollar ($)' },
  { value: 'EUR', label: 'EUR — Euro (€)' },
  { value: 'GBP', label: 'GBP — British Pound (£)' },
  { value: 'CAD', label: 'CAD — Canadian Dollar (CA$)' },
  { value: 'AUD', label: 'AUD — Australian Dollar (A$)' },
];

// ── Form state ─────────────────────────────────────────────────────────────────

interface GeneralFormState {
  orgName: string;
  timezone: string;
  currency: string;
}

const DEFAULT_STATE: GeneralFormState = {
  orgName: 'BPOS Real Estate Partners',
  timezone: 'America/New_York',
  currency: 'USD',
};

// ── Component ──────────────────────────────────────────────────────────────────

export function GeneralSettings() {
  const [form, setForm] = React.useState<GeneralFormState>(DEFAULT_STATE);
  const [saved, setSaved] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);

  const hasChanges =
    form.orgName !== DEFAULT_STATE.orgName ||
    form.timezone !== DEFAULT_STATE.timezone ||
    form.currency !== DEFAULT_STATE.currency;

  function setField<K extends keyof GeneralFormState>(key: K, value: GeneralFormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setSaved(false);
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!form.orgName.trim()) return;
    setIsSaving(true);
    setTimeout(() => {
      setIsSaving(false);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    }, 500);
  }

  return (
    <div className="space-y-6 max-w-xl">
      <form onSubmit={handleSave} noValidate className="space-y-6">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold text-[var(--muted-foreground)] uppercase tracking-wider">
              Organization
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="orgName">Organization Name</Label>
              <Input
                id="orgName"
                value={form.orgName}
                onChange={(e) => setField('orgName', e.target.value)}
                placeholder="Your organization name"
                required
              />
              <p className="text-xs text-[var(--muted-foreground)]">
                This name appears in reports and exports.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold text-[var(--muted-foreground)] uppercase tracking-wider">
              Localization
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="timezone">Timezone</Label>
              <Select
                value={form.timezone}
                onValueChange={(v) => setField('timezone', v)}
              >
                <SelectTrigger id="timezone">
                  <SelectValue placeholder="Select timezone" />
                </SelectTrigger>
                <SelectContent>
                  {TIMEZONES.map((tz) => (
                    <SelectItem key={tz.value} value={tz.value}>
                      {tz.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-[var(--muted-foreground)]">
                Used for report timestamps and alert scheduling.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="currency">Default Currency</Label>
              <Select
                value={form.currency}
                onValueChange={(v) => setField('currency', v)}
              >
                <SelectTrigger id="currency">
                  <SelectValue placeholder="Select currency" />
                </SelectTrigger>
                <SelectContent>
                  {CURRENCIES.map((c) => (
                    <SelectItem key={c.value} value={c.value}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-[var(--muted-foreground)]">
                All financial figures will be displayed in this currency.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Save bar */}
        <div className="flex items-center gap-3">
          <Button
            type="submit"
            disabled={isSaving || !hasChanges}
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
                Save Changes
              </>
            )}
          </Button>

          {saved && (
            <span className="flex items-center gap-1.5 text-sm text-[#22c97a]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#22c97a]" aria-hidden="true" />
              Changes saved
            </span>
          )}
        </div>
      </form>
    </div>
  );
}
