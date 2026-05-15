'use client';

import * as React from 'react';
import { TrendingUp, TrendingDown, ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface InsightCardProps {
  direction: 'positive' | 'negative' | 'neutral';
  whatChanged: string;
  whyItMatters: string;
  suggestedAction?: {
    label: string;
    onClick?: () => void;
  };
  className?: string;
}

export function InsightCard({
  direction,
  whatChanged,
  whyItMatters,
  suggestedAction,
  className,
}: InsightCardProps) {
  const isPositive = direction === 'positive';
  const isNeutral = direction === 'neutral';

  const Icon = isNeutral ? TrendingUp : isPositive ? TrendingUp : TrendingDown;

  return (
    <div
      className={cn(
        'relative rounded-lg border-l-4 p-4',
        isNeutral
          ? 'border-l-[var(--primary)] bg-[var(--primary)]/5'
          : isPositive
          ? 'border-l-[#22c97a] bg-[#22c97a]/5'
          : 'border-l-[#f5a623] bg-[#f5a623]/5',
        className
      )}
    >
      <div className="flex items-start gap-3">
        {/* Icon */}
        <div
          className={cn(
            'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
            isNeutral
              ? 'bg-[var(--primary)]/15 text-[var(--primary)]'
              : isPositive
              ? 'bg-[#22c97a]/15 text-[#22c97a]'
              : 'bg-[#f5a623]/15 text-[#f5a623]'
          )}
        >
          <Icon className="h-4 w-4" />
        </div>

        {/* Content */}
        <div className="min-w-0 flex-1 space-y-1.5">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
              What changed
            </span>
            <p className="mt-0.5 text-sm font-medium text-[var(--foreground)]">
              {whatChanged}
            </p>
          </div>

          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
              Why it matters
            </span>
            <p className="mt-0.5 text-sm text-[var(--muted-foreground)]">
              {whyItMatters}
            </p>
          </div>

          {suggestedAction && (
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                Suggested action
              </span>
              <button
                type="button"
                onClick={suggestedAction.onClick}
                className={cn(
                  'mt-0.5 flex items-center gap-1.5 text-sm font-medium transition-opacity hover:opacity-80',
                  isNeutral
                    ? 'text-[var(--primary)]'
                    : isPositive
                    ? 'text-[#22c97a]'
                    : 'text-[#f5a623]'
                )}
              >
                {suggestedAction.label}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
