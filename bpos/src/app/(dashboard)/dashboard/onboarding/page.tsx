'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { UserPlus, Search, Calendar, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/shared/empty-state';
import { generateOnboardingProperties, type OnboardingProperty } from '@/lib/seed-data';

// ── Helpers ─────────────────────────────────────────────────────────────────

function daysUntil(dateStr: string): number {
  const diff = new Date(dateStr).getTime() - Date.now();
  return Math.max(0, Math.round(diff / 86400000));
}

function progressColor(pct: number): string {
  if (pct >= 80) return 'text-[#22c97a]';
  if (pct >= 50) return 'text-[#f5a623]';
  return 'text-[#e8504a]';
}

// ── Property list item ───────────────────────────────────────────────────────

interface PropertyItemProps {
  property: OnboardingProperty;
  isSelected: boolean;
  onClick: () => void;
}

function PropertyItem({ property, isSelected, onClick }: PropertyItemProps) {
  const days = daysUntil(property.goLiveDate);
  const isUrgent = days <= 14;

  return (
    <button
      onClick={onClick}
      className={cn(
        'w-full text-left px-3 py-3 rounded-lg transition-colors border',
        isSelected
          ? 'bg-[var(--primary)]/10 border-[var(--primary)]/30'
          : 'hover:bg-[var(--muted)]/50 border-transparent hover:border-[var(--border)]'
      )}
    >
      <div className="flex items-start justify-between gap-2 mb-1.5">
        <p className="text-xs font-semibold text-[var(--foreground)] leading-tight truncate flex-1">
          {property.propertyName}
        </p>
        <span
          className={cn(
            'text-[10px] font-mono tabular-nums shrink-0',
            progressColor(property.completionPct)
          )}
        >
          {property.completionPct}%
        </span>
      </div>

      <Progress value={property.completionPct} className="h-1.5 mb-2" />

      <div className="flex items-center gap-1.5 text-[10px] text-[var(--muted-foreground)]">
        <Calendar className="h-3 w-3 shrink-0" />
        <span className={cn(isUrgent ? 'text-[#f5a623] font-medium' : '')}>
          Go-live in {days}d
        </span>
      </div>
    </button>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function OnboardingPage() {
  const router = useRouter();
  const [properties] = React.useState<OnboardingProperty[]>(() => generateOnboardingProperties());
  const [search, setSearch] = React.useState('');

  const filtered = properties.filter((p) =>
    p.propertyName.toLowerCase().includes(search.toLowerCase()) ||
    p.city.toLowerCase().includes(search.toLowerCase())
  );

  const avgCompletion =
    properties.length > 0
      ? Math.round(properties.reduce((s, p) => s + p.completionPct, 0) / properties.length)
      : 0;

  const upcomingGoLives = properties.filter((p) => daysUntil(p.goLiveDate) <= 30).length;

  return (
    <div className="flex h-[calc(100vh-57px)] overflow-hidden">
      {/* ── Left sidebar ────────────────────────────────────────────────── */}
      <div className="w-[280px] shrink-0 border-r border-[var(--border)] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-3 py-3 border-b border-[var(--border)] shrink-0 space-y-3">
          <div>
            <h2 className="text-sm font-semibold text-[var(--foreground)]">Onboarding</h2>
            <p className="text-xs text-[var(--muted-foreground)]">{properties.length} properties</p>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-1.5">
            <div className="rounded-lg bg-[var(--muted)]/50 px-2 py-2 text-center">
              <p className="text-sm font-bold tabular-nums font-mono text-[var(--foreground)]">
                {properties.length}
              </p>
              <p className="text-[10px] text-[var(--muted-foreground)] mt-0.5">Total</p>
            </div>
            <div className="rounded-lg bg-[var(--muted)]/50 px-2 py-2 text-center">
              <p className="text-sm font-bold tabular-nums font-mono text-[#3d7fff]">
                {avgCompletion}%
              </p>
              <p className="text-[10px] text-[var(--muted-foreground)] mt-0.5">Avg</p>
            </div>
            <div className="rounded-lg bg-[var(--muted)]/50 px-2 py-2 text-center">
              <p className={cn(
                'text-sm font-bold tabular-nums font-mono',
                upcomingGoLives > 0 ? 'text-[#f5a623]' : 'text-[var(--foreground)]'
              )}>
                {upcomingGoLives}
              </p>
              <p className="text-[10px] text-[var(--muted-foreground)] mt-0.5">Soon</p>
            </div>
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--muted-foreground)] pointer-events-none" />
            <Input
              placeholder="Search properties..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 h-8 text-xs"
            />
          </div>
        </div>

        {/* List */}
        <div className="flex-1 overflow-auto p-2 space-y-1">
          {filtered.length === 0 ? (
            <p className="text-xs text-[var(--muted-foreground)] text-center py-4">
              No properties found
            </p>
          ) : (
            filtered.map((prop) => (
              <PropertyItem
                key={prop.propertyId}
                property={prop}
                isSelected={false}
                onClick={() => router.push(`/dashboard/onboarding/${prop.propertyId}`)}
              />
            ))
          )}
        </div>
      </div>

      {/* ── Right area — empty state ─────────────────────────────────────── */}
      <div className="flex-1 flex items-center justify-center overflow-auto">
        <EmptyState
          icon={UserPlus}
          title="Select a property to onboard"
          description="Choose a property from the list to view and manage its onboarding checklist, track go-live progress, and document completion."
        />
      </div>
    </div>
  );
}
