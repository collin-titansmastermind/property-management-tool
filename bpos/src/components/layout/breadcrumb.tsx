'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronRight, ChevronLeft } from 'lucide-react';
import { cn } from '@/lib/utils';

// ── Route segment → readable label map ────────────────────────────────────────

const SEGMENT_LABELS: Record<string, string> = {
  // Top-level
  dashboard:    'Dashboard',

  // New IA — primary nav
  deals:        'Deals',
  portfolio:    'Portfolio',
  analytics:    'Analytics',
  settings:     'Settings',

  // Analytics sub-pages
  pl:           'P&L',
  occupancy:    'Occupancy',
  units:        'Units',
  compare:      'Compare',
  delinquency:  'Delinquency',

  // Deal pipeline (legacy routes still active)
  screening:    'Deals',
  underwriting: 'Underwriting',
  diligence:    'Diligence',

  // Operations (legacy routes still active)
  onboarding:   'Onboarding',
  tracking:     'Portfolio',
  planlock:     'PlanLock',
  capex:        'CapEx',

  // Business plan tab
  plan:         'Business Plan',
};

function toLabel(segment: string): string {
  return (
    SEGMENT_LABELS[segment] ??
    segment.charAt(0).toUpperCase() + segment.slice(1)
  );
}

// ── Crumb shape ────────────────────────────────────────────────────────────────

type Crumb = {
  label: string;
  href: string;
  isLast: boolean;
};

// ── Build crumbs from pathname ─────────────────────────────────────────────────

function buildCrumbs(pathname: string): Crumb[] {
  const segments = pathname.split('/').filter(Boolean);

  return segments.map((segment, index) => ({
    label: toLabel(segment),
    href: '/' + segments.slice(0, index + 1).join('/'),
    isLast: index === segments.length - 1,
  }));
}

// ── Component ──────────────────────────────────────────────────────────────────

export function Breadcrumb() {
  const pathname = usePathname();
  const crumbs = buildCrumbs(pathname);

  if (crumbs.length === 0) return null;

  // ── Mobile: back arrow + current page title ────────────────────────────────
  const currentCrumb = crumbs[crumbs.length - 1];
  const previousCrumb = crumbs.length > 1 ? crumbs[crumbs.length - 2] : null;

  return (
    <nav aria-label="Breadcrumb">
      {/* Mobile view: back link + page title */}
      <div className="flex items-center gap-1.5 sm:hidden">
        {previousCrumb ? (
          <Link
            href={previousCrumb.href}
            aria-label={`Back to ${previousCrumb.label}`}
            className="flex h-6 w-6 items-center justify-center rounded text-muted-foreground transition-colors hover:text-foreground"
          >
            <ChevronLeft size={14} aria-hidden="true" />
          </Link>
        ) : null}
        <span className="text-sm font-medium text-foreground">
          {currentCrumb.label}
        </span>
      </div>

      {/* Desktop view: full breadcrumb trail */}
      <ol
        className={cn('hidden sm:flex items-center gap-1')}
        aria-label="Breadcrumb trail"
      >
        {crumbs.map((crumb, index) => (
          <li key={crumb.href} className="flex items-center gap-1">
            {index > 0 && (
              <ChevronRight
                size={13}
                className="shrink-0 text-muted-foreground"
                aria-hidden="true"
              />
            )}

            {crumb.isLast ? (
              <span
                aria-current="page"
                className="text-sm font-medium text-foreground"
              >
                {crumb.label}
              </span>
            ) : (
              <Link
                href={crumb.href}
                className="text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                {crumb.label}
              </Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
