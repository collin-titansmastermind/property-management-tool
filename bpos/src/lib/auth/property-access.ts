import type { Profile } from '@/generated/prisma';
import type { UserRole } from '@/lib/auth/permissions';

/**
 * Property access enforcement utilities.
 *
 * The `propertyAccess` field on Profile is a JSON value that is either:
 *   - `null` or `"all"` — the user can access every property
 *   - an array of property IDs (numbers) — the user is restricted to those properties
 *
 * SUPERADMIN and ADMIN roles always have full access regardless of the field value.
 */

function isUnrestricted(profile: Profile): boolean {
  const role = profile.role as UserRole;
  if (role === 'SUPERADMIN' || role === 'ADMIN') return true;
  if (profile.propertyAccess === null || profile.propertyAccess === 'all') return true;
  return false;
}

function getAllowedPropertyIds(profile: Profile): number[] {
  if (isUnrestricted(profile)) return [];
  if (!Array.isArray(profile.propertyAccess)) return [];
  return profile.propertyAccess.map((id: unknown) => Number(id));
}

/**
 * Returns a Prisma `where` clause fragment for filtering properties by access.
 *
 * - For SUPERADMIN/ADMIN or `propertyAccess = null/"all"`: returns `{}` (no filter)
 * - For restricted users: returns `{ id: { in: [...ids] } }`
 *
 * Usage:
 *   const where = { ...otherFilters, ...getPropertyFilter(profile) };
 */
export function getPropertyFilter(profile: Profile): Record<string, unknown> {
  if (isUnrestricted(profile)) return {};
  const ids = getAllowedPropertyIds(profile);
  return { id: { in: ids } };
}

/**
 * Returns a Prisma `where` clause fragment for filtering records that have a
 * `propertyId` foreign key (e.g. CapExProject, Onboarding, etc.).
 *
 * - For unrestricted users: returns `{}` (no filter)
 * - For restricted users: returns `{ propertyId: { in: [...ids] } }`
 */
export function getPropertyIdFilter(profile: Profile): Record<string, unknown> {
  if (isUnrestricted(profile)) return {};
  const ids = getAllowedPropertyIds(profile);
  return { propertyId: { in: ids } };
}

/**
 * Checks if a profile has access to a specific property ID.
 *
 * Use this in single-resource endpoints (GET/PUT/DELETE by propertyId).
 */
export function hasPropertyAccess(profile: Profile, propertyId: number): boolean {
  if (isUnrestricted(profile)) return true;
  const ids = getAllowedPropertyIds(profile);
  return ids.includes(propertyId);
}
