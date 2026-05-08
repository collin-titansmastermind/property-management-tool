'use client';

import { useUserContext, type UserContextValue } from '@/contexts/user-context';
import type { ProfileRecord } from '@/lib/auth/guards';
import type { UserRole } from '@/lib/auth/permissions';

// ── Return type ───────────────────────────────────────────────────────────────

export type UseUserResult = {
  user: UserContextValue['user'];
  profile: ProfileRecord | null;
  role: UserRole | null;
  isLoading: boolean;
  error: string | null;
};

// ── Hook ──────────────────────────────────────────────────────────────────────

/**
 * Returns the currently authenticated Supabase user and their BPOS profile.
 *
 * Reads from the shared UserProvider context — a single API call is made
 * at the provider level and the result is shared across all consumers.
 *
 * Must be used inside a <UserProvider>.
 */
export function useUser(): UseUserResult {
  return useUserContext();
}
