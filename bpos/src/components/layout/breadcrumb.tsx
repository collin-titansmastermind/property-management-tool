'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronRight } from 'lucide-react';

// ── Route segment → readable label map ────────────────────────────────────────

const SEGMENT_LABELS: Record<string, string> = {
  dashboard:    'Dashboard',
  analytics:    'Analytics',
  pl:           'P&L',
  occupancy:    'Occupancy',
  units:        'Units',
  compare:      'Compare',
  delinquency:  'Delinquency',
  screening:    'Screening',
  underwriting: 'Underwriting',
  diligence:    'Diligence',
  onboarding:   'Onboarding',
  tracking:     'Tracking',
  planlock:     'PlanLock',
  capex:        'CapEx',
  settings:     'Settings',
};

function toLabel(segment: string): string {
  return SEGMENT_LABELS[segment] ?? segment.charAt(0).toUpperCase() + segment.slice(1);
}

// ── Crumb shape ────────────────────────────────────────────────────────────────

type Crumb = {
  label: string;
  href: string;
  isLast: boolean;
};

// ── Build crumbs from pathname ─────────────────────────────────────────────────

function buildCrumbs(pathname: string): Crumb[] {
  // Split on '/' and filter empty strings
  const segments = pathname.split('/').filter(Boolean);

  return segments.map((segment, index) => {
    const href = '/' + segments.slice(0, index + 1).join('/');
    return {
      label: toLabel(segment),
      href,
      isLast: index === segments.length - 1,
    };
  });
}

// ── Component ──────────────────────────────────────────────────────────────────

export function Breadcrumb() {
  const pathname = usePathname();
  const crumbs = buildCrumbs(pathname);

  if (crumbs.length === 0) return null;

  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex items-center gap-1">
        {crumbs.map((crumb, index) => (
          <li key={crumb.href} className="flex items-center gap-1">
            {index > 0 && (
              <ChevronRight
                size={13}
                className="shrink-0 text-[#555c66]"
                aria-hidden="true"
              />
            )}

            {crumb.isLast ? (
              <span
                aria-current="page"
                className="text-sm font-medium text-[#e8eaed]"
              >
                {crumb.label}
              </span>
            ) : (
              <Link
                href={crumb.href}
                className="text-sm text-[#8c939e] transition-colors hover:text-[#e8eaed]"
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
