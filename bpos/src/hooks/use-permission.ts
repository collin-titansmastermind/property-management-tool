'use client';

import { useMemo } from 'react';
import { useUser } from '@/hooks/use-user';
import {
  getPermission,
  canEdit as checkCanEdit,
  canRead as checkCanRead,
  type ModuleKey,
  type Permission,
  type UserRole,
} from '@/lib/auth/permissions';

// ── Return type ───────────────────────────────────────────────────────────────

export type UsePermissionResult = {
  permission: Permission;
  canEdit: boolean;
  canRead: boolean;
  isHidden: boolean;
};

// ── Hook ──────────────────────────────────────────────────────────────────────

/**
 * Returns the current user's permission level for a given module.
 *
 * While the user is loading (isLoading = true), defaults to the most
 * restrictive level ('hidden') so UI renders safely before auth resolves.
 *
 * Example:
 *
 *   const { canEdit, isHidden } = usePermission('underwriting');
 *
 *   if (isHidden) return null;
 *   return <UnderwritingPanel readOnly={!canEdit} />;
 */
export function usePermission(module: ModuleKey): UsePermissionResult {
  const { role, isLoading } = useUser();

  return useMemo<UsePermissionResult>(() => {
    // Default to hidden while loading or when no role is available
    if (isLoading || !role) {
      return {
        permission: 'hidden',
        canEdit: false,
        canRead: false,
        isHidden: true,
      };
    }

    const permission = getPermission(role as UserRole, module);

    return {
      permission,
      canEdit: checkCanEdit(role as UserRole, module),
      canRead: checkCanRead(role as UserRole, module),
      isHidden: permission === 'hidden',
    };
  }, [role, module, isLoading]);
}
