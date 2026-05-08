'use client';

import * as React from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ChevronLeft, Calendar, CheckCircle2, Search } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { OnboardingChecklist } from '@/components/modules/onboarding/onboarding-checklist';
import {
  generateOnboardingProperties,
  generateOnboardingChecklist,
  type OnboardingProperty,
  type OnboardingCategory,
} from '@/lib/seed-data';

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

function calcProgress(categories: OnboardingCategory[]): number {
  const all = categories.flatMap((c) => c.items);
  if (all.length === 0) return 0;
  return Math.round((all.filter((i) => i.checked).length / all.length) * 100);
}

interface PropertyItemProps {
  property: OnboardingProperty;
  isSelected: boolean;
  onClick: () => void;
}

function PropertyItem({ property, isSelected, onClick }: PropertyItemProps) {
  const days = daysUntil(property.goLiveDate);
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
        <span className={cn('text-[10px] font-mono tabular-nums shrink-0', progressColor(property.completionPct))}>
          {property.completionPct}%
        </span>
      </div>
      <Progress value={property.completionPct} className="h-1.5 mb-2" />
      <div className="flex items-center gap-1.5 text-[10px] text-[var(--muted-foreground)]">
        <Calendar className="h-3 w-3 shrink-0" />
        <span className={cn(days <= 14 ? 'text-[#f5a623] font-medium' : '')}>
          Go-live in {days}d
        </span>
      </div>
    </button>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function OnboardingDetailPage() {
  const params = useParams();
  const router = useRouter();
  const propertyId = Number(params.propertyId);

  const [allProperties] = React.useState<OnboardingProperty[]>(() => generateOnboardingProperties());
  const [search, setSearch] = React.useState('');

  const property = allProperties.find((p) => p.propertyId === propertyId) ?? allProperties[0];

  const [categories, setCategories] = React.useState<OnboardingCategory[]>(() =>
    generateOnboardingChecklist(property.propertyId)
  );

  // Reset when property changes
  React.useEffect(() => {
    setCategories(generateOnboardingChecklist(property.propertyId));
  }, [property.propertyId]);

  const overallProgress = calcProgress(categories);
  const totalItems = categories.flatMap((c) => c.items).length;
  const completedItems = categories.flatMap((c) => c.items).filter((i) => i.checked).length;
  const days = daysUntil(property.goLiveDate);
  const isUrgent = days <= 14;

  const filtered = allProperties.filter((p) =>
    p.propertyName.toLowerCase().includes(search.toLowerCase())
  );

  const progressBarColor =
    overallProgress >= 80 ? 'text-[#22c97a]' : overallProgress >= 50 ? 'text-[#f5a623]' : 'text-[#e8504a]';

  return (
    <div className="flex h-[calc(100vh-57px)] overflow-hidden">
      {/* ── Left sidebar ────────────────────────────────────────────────── */}
      <div className="w-[280px] shrink-0 border-r border-[var(--border)] flex flex-col overflow-hidden">
        <div className="px-3 py-3 border-b border-[var(--border)] shrink-0 space-y-2">
          <div>
            <h2 className="text-sm font-semibold text-[var(--foreground)]">Onboarding</h2>
            <p className="text-xs text-[var(--muted-foreground)]">{allProperties.length} properties</p>
          </div>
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
        <div className="flex-1 overflow-auto p-2 space-y-1">
          {filtered.map((prop) => (
            <PropertyItem
              key={prop.propertyId}
              property={prop}
              isSelected={prop.propertyId === property.propertyId}
              onClick={() => router.push(`/dashboard/onboarding/${prop.propertyId}`)}
            />
          ))}
        </div>
      </div>

      {/* ── Main content ────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-auto min-w-0">
        <div className="max-w-4xl mx-auto px-6 py-6 space-y-6">
          {/* Breadcrumb */}
          <button
            onClick={() => router.push('/dashboard/onboarding')}
            className="flex items-center gap-1 text-xs text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Onboarding
          </button>

          {/* Header */}
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <h1 className="font-display text-xl font-semibold text-[var(--foreground)] truncate">
                  {property.propertyName}
                </h1>
                <p className="text-sm text-[var(--muted-foreground)] mt-0.5">
                  {property.address}, {property.city}, {property.state}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <div
                  className={cn(
                    'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium border',
                    isUrgent
                      ? 'text-[#f5a623] bg-[#f5a623]/10 border-[#f5a623]/20'
                      : 'text-[var(--muted-foreground)] bg-[var(--muted)] border-[var(--border)]'
                  )}
                >
                  <Calendar className="h-3.5 w-3.5" />
                  Go-live in {days} days
                </div>
              </div>
            </div>

            {/* Overall progress bar */}
            <div className="flex items-center gap-3">
              <Progress value={overallProgress} className="flex-1 h-2" />
              <span className={cn('text-sm font-semibold tabular-nums font-mono shrink-0', progressBarColor)}>
                {overallProgress}%
              </span>
              <span className="text-xs text-[var(--muted-foreground)] shrink-0">
                {completedItems}/{totalItems} items
              </span>
            </div>
          </div>

          {/* Summary cards */}
          <div className="grid grid-cols-3 gap-4">
            {categories.slice(0, 3).map((cat) => {
              const catCompleted = cat.items.filter((i) => i.checked).length;
              const catTotal = cat.items.length;
              const catPct = catTotal > 0 ? Math.round((catCompleted / catTotal) * 100) : 0;
              return (
                <div key={cat.key} className="rounded-lg border border-[var(--border)] bg-[var(--card)] px-4 py-3">
                  <p className="text-xs font-medium text-[var(--muted-foreground)] uppercase tracking-wider mb-2">
                    {cat.label}
                  </p>
                  <div className="flex items-center justify-between">
                    <span className={cn('text-lg font-bold font-mono tabular-nums', progressColor(catPct))}>
                      {catPct}%
                    </span>
                    <span className="text-xs text-[var(--muted-foreground)]">
                      {catCompleted}/{catTotal}
                    </span>
                  </div>
                  <Progress value={catPct} className="h-1 mt-2" />
                </div>
              );
            })}
          </div>

          {/* Checklist */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Onboarding Checklist</CardTitle>
              <p className="text-xs text-[var(--muted-foreground)]">
                Complete each section before the property goes live
              </p>
            </CardHeader>
            <CardContent>
              <OnboardingChecklist categories={categories} onChange={setCategories} />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
