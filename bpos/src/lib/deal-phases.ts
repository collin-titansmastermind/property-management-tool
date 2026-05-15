// ── Deal phase configuration ───────────────────────────────────────────────────
//
// Single source of truth for phase names, colors, and status mappings.
// Previously duplicated across pipeline-status.tsx, pipeline-board.tsx,
// phase-stepper.tsx, and deal-list-table.tsx.

export const DEAL_PHASES = [
  { key: 'SCREENING',    label: 'Screening',    color: '#8B5CF6' },
  { key: 'UNDERWRITING', label: 'Underwriting', color: '#F59E0B' },
  { key: 'DILIGENCE',    label: 'Diligence',    color: '#3B82F6' },
  { key: 'LOI',          label: 'LOI',          color: '#22C55E' },
  { key: 'PSA',          label: 'PSA',          color: '#22C55E' },
  { key: 'CLOSED',       label: 'Closed',       color: '#22C55E' },
  { key: 'DEAD',         label: 'Archived',     color: '#71717A' },
] as const;

export type DealPhaseKey = typeof DEAL_PHASES[number]['key'];

// ── Lookup helpers ────────────────────────────────────────────────────────────

/**
 * Returns the hex color for a given deal status key.
 * Falls back to the DEAD phase color for unknown statuses.
 */
export function getPhaseColor(status: string): string {
  return (
    DEAL_PHASES.find((p) => p.key === status)?.color ??
    '#71717A'
  );
}

/**
 * Returns the display label for a given deal status key.
 * Falls back to title-casing the raw status for unknown values.
 */
export function getPhaseLabel(status: string): string {
  return (
    DEAL_PHASES.find((p) => p.key === status)?.label ??
    status.charAt(0) + status.slice(1).toLowerCase()
  );
}

// ── Archived statuses ─────────────────────────────────────────────────────────

export const ARCHIVED_PHASE_KEYS: DealPhaseKey[] = ['CLOSED', 'DEAD'];

/**
 * Returns true when the given status represents an archived/terminal deal.
 */
export function isArchivedPhase(status: string): boolean {
  return ARCHIVED_PHASE_KEYS.includes(status as DealPhaseKey);
}
