// ── Shared formatting utilities ────────────────────────────────────────────────
//
// Centralises currency, number, time, and text formatting that was previously
// duplicated across 30+ component files.

// ── Currency ──────────────────────────────────────────────────────────────────

/**
 * Compact currency string: $1.2M, $142.3K, $820
 */
export function fmtCurrency(n: number): string {
  if (Math.abs(n) >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (Math.abs(n) >= 1_000) return `$${(n / 1_000).toFixed(0)}K`;
  return `$${n.toLocaleString()}`;
}

/**
 * Full-precision currency string: $142,300
 */
export function fmtCurrencyFull(n: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(n);
}

/**
 * Percentage string with configurable decimal places: "94.2%"
 */
export function fmtPercent(n: number, decimals = 1): string {
  return `${n.toFixed(decimals)}%`;
}

/**
 * Locale-formatted integer: "1,234"
 */
export function fmtNumber(n: number): string {
  return n.toLocaleString('en-US');
}

// ── Time ─────────────────────────────────────────────────────────────────────

/**
 * Human-readable relative time: "just now", "18m ago", "4h ago", "3d ago"
 */
export function relativeTime(date: string | Date): string {
  const delta = Date.now() - new Date(date).getTime();
  const minutes = Math.floor(delta / 60_000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

/**
 * Number of whole days elapsed since the given date (minimum 0).
 */
export function daysAgo(date: string | Date): number {
  const ms = Date.now() - new Date(date).getTime();
  return Math.max(0, Math.floor(ms / 86_400_000));
}

// ── Text ─────────────────────────────────────────────────────────────────────

/**
 * Extracts initials from a full name: "John Doe" → "JD"
 * Handles single-word names: "John" → "J"
 */
export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '';
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

// ── Property status ───────────────────────────────────────────────────────────

export type PropertyStatus = 'on_track' | 'needs_attention' | 'critical';

/**
 * Derives a property status from occupancy rate and high-alert presence.
 * Centralises logic previously duplicated in tracking/page.tsx and
 * tracking/[propertyId]/page.tsx.
 */
export function derivePropertyStatus(
  occupancyPct: number,
  hasHighAlert: boolean
): PropertyStatus {
  if (hasHighAlert || occupancyPct < 80) return 'critical';
  if (occupancyPct < 90) return 'needs_attention';
  return 'on_track';
}
