/**
 * Role-based permission matrix for BPOS.
 *
 * Roles mirror the UserRole enum in prisma/schema.prisma.
 * Modules map to the 9 functional areas of the application.
 * Permissions follow a three-level scale: edit > read > hidden.
 */

// ── Types ─────────────────────────────────────────────────────────────────────

export type ModuleKey =
  | 'screening'
  | 'underwriting'
  | 'capex'
  | 'diligence'
  | 'onboarding'
  | 'planlock'
  | 'tracking'
  | 'dashboard'
  | 'users';

export type Permission = 'edit' | 'read' | 'hidden';

/**
 * UserRole values exactly mirror the Prisma schema enum.
 * Keep this in sync with prisma/schema.prisma → enum UserRole.
 */
export type UserRole =
  | 'SUPERADMIN'
  | 'ADMIN'
  | 'ASSET_MANAGER'
  | 'UNDERWRITER'
  | 'PROPERTY_MANAGER'
  | 'READ_ONLY'
  | 'DASHBOARD'
  | 'TRACKER';

// ── Permission Matrix ─────────────────────────────────────────────────────────

/**
 * Full permission matrix.
 *
 * Columns (left to right):
 *   screening | underwriting | capex | diligence | onboarding | planlock | tracking | dashboard | users
 */
export const PERMISSION_MATRIX: Record<UserRole, Record<ModuleKey, Permission>> = {
  SUPERADMIN: {
    screening:    'edit',
    underwriting: 'edit',
    capex:        'edit',
    diligence:    'edit',
    onboarding:   'edit',
    planlock:     'edit',
    tracking:     'edit',
    dashboard:    'edit',
    users:        'edit',
  },

  ADMIN: {
    screening:    'edit',
    underwriting: 'edit',
    capex:        'edit',
    diligence:    'edit',
    onboarding:   'edit',
    planlock:     'edit',
    tracking:     'edit',
    dashboard:    'edit',
    users:        'edit',
  },

  ASSET_MANAGER: {
    screening:    'edit',
    underwriting: 'edit',
    capex:        'edit',
    diligence:    'read',
    onboarding:   'edit',
    planlock:     'hidden',
    tracking:     'read',
    dashboard:    'read',
    users:        'hidden',
  },

  UNDERWRITER: {
    screening:    'edit',
    underwriting: 'edit',
    capex:        'edit',
    diligence:    'edit',
    onboarding:   'read',   // "upload" maps to read — write access is managed at upload component level
    planlock:     'hidden',
    tracking:     'read',
    dashboard:    'read',
    users:        'hidden',
  },

  PROPERTY_MANAGER: {
    screening:    'read',
    underwriting: 'read',
    capex:        'edit',
    diligence:    'edit',
    onboarding:   'edit',
    planlock:     'hidden',
    tracking:     'read',
    dashboard:    'read',
    users:        'hidden',
  },

  READ_ONLY: {
    screening:    'read',
    underwriting: 'read',
    capex:        'read',
    diligence:    'read',
    onboarding:   'read',
    planlock:     'hidden',
    tracking:     'read',
    dashboard:    'read',
    users:        'hidden',
  },

  DASHBOARD: {
    screening:    'hidden',
    underwriting: 'hidden',
    capex:        'hidden',
    diligence:    'hidden',
    onboarding:   'hidden',
    planlock:     'hidden',
    tracking:     'hidden',
    dashboard:    'read',
    users:        'hidden',
  },

  TRACKER: {
    screening:    'hidden',
    underwriting: 'hidden',
    capex:        'hidden',
    diligence:    'hidden',
    onboarding:   'hidden',
    planlock:     'hidden',
    tracking:     'read',
    dashboard:    'read',
    users:        'hidden',
  },
} as const;

// ── Permission Helpers ────────────────────────────────────────────────────────

/**
 * Returns the raw permission level for a role/module combination.
 * Falls back to 'hidden' for any unknown role or module.
 */
export function getPermission(role: UserRole, module: ModuleKey): Permission {
  return PERMISSION_MATRIX[role]?.[module] ?? 'hidden';
}

/**
 * Returns true when the role can edit the given module.
 */
export function canEdit(role: UserRole, module: ModuleKey): boolean {
  return getPermission(role, module) === 'edit';
}

/**
 * Returns true when the role can read (or edit) the given module.
 * Edit implies read access.
 */
export function canRead(role: UserRole, module: ModuleKey): boolean {
  const permission = getPermission(role, module);
  return permission === 'read' || permission === 'edit';
}

/**
 * Returns all modules that are NOT hidden for a given role.
 * Used to build role-specific navigation.
 */
export function getVisibleModules(role: UserRole): ModuleKey[] {
  const matrix = PERMISSION_MATRIX[role];
  if (!matrix) return [];

  return (Object.keys(matrix) as ModuleKey[]).filter(
    (module) => matrix[module] !== 'hidden'
  );
}
