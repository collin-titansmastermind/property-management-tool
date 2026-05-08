/**
 * Server-side auth guards for API route handlers.
 *
 * Usage in a route handler:
 *
 *   import { requireAuth, requirePermission } from '@/lib/auth/guards';
 *
 *   export async function GET() {
 *     const { profile } = await requireAuth();
 *     // ...
 *   }
 *
 *   export async function POST() {
 *     const { profile } = await requirePermission('underwriting', 'edit');
 *     // ...
 *   }
 */

import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { db } from '@/lib/db';
import { getPermission, type ModuleKey, type UserRole } from '@/lib/auth/permissions';

// ── Inline profile type ───────────────────────────────────────────────────────
// This mirrors the Profile model in prisma/schema.prisma.
// Replace with `import type { Profile } from '@/generated/prisma/client'`
// once `npx prisma generate` has been run.

export type ProfileRecord = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  status: string;
  mustChangePassword: boolean;
  propertyAccess: unknown;
};

// Supabase User shape we care about (subset of the full type)
export type SupabaseUser = {
  id: string;
  email?: string;
};

// Combined result returned by all guard functions
export type AuthResult = {
  user: SupabaseUser;
  profile: ProfileRecord;
};

// ── Auth error helpers ────────────────────────────────────────────────────────

function unauthorizedResponse(message = 'Unauthorized'): Response {
  return NextResponse.json({ data: null, error: { message } }, { status: 401 });
}

function forbiddenResponse(message = 'Forbidden'): Response {
  return NextResponse.json({ data: null, error: { message } }, { status: 403 });
}

// ── Core: getAuthUser ─────────────────────────────────────────────────────────

/**
 * Retrieves the currently authenticated Supabase user and their BPOS profile.
 * Returns null when the session is absent or the profile does not exist.
 *
 * Does NOT throw — use this when you want to handle the unauthenticated case
 * yourself.
 */
export async function getAuthUser(): Promise<AuthResult | null> {
  const supabase = await createClient();

  const {
    data: { user },
    error: sessionError,
  } = await supabase.auth.getUser();

  if (sessionError || !user) {
    return null;
  }

  // Query the profile by the Supabase user id.
  // The Profile model uses the Supabase auth UUID as its primary key.
  let profile: ProfileRecord | null = null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    profile = await (db as any).profile.findUnique({
      where: { id: user.id },
    }) as ProfileRecord | null;
  } catch (err) {
    console.error('[getAuthUser] Prisma query failed:', err);
    return null;
  }

  if (!profile) {
    return null;
  }

  return {
    user: { id: user.id, email: user.email },
    profile,
  };
}

// ── requireAuth ───────────────────────────────────────────────────────────────

/**
 * Asserts the request is authenticated.
 * Throws a 401 Response if the session is missing or invalid.
 *
 * Use inside API route handlers with try/catch, or as a direct throw:
 *
 *   const { profile } = await requireAuth();
 */
export async function requireAuth(): Promise<AuthResult> {
  const result = await getAuthUser();

  if (!result) {
    throw unauthorizedResponse();
  }

  return result;
}

// ── requirePermission ─────────────────────────────────────────────────────────

/**
 * Asserts the authenticated user has at least `minLevel` access to `module`.
 * Throws a 401 Response when unauthenticated, 403 when permission is
 * insufficient.
 *
 * Permission hierarchy: edit > read > hidden
 *
 * @param module   - One of the 9 ModuleKey values
 * @param minLevel - The minimum required level: 'read' or 'edit'
 */
export async function requirePermission(
  module: ModuleKey,
  minLevel: 'read' | 'edit'
): Promise<AuthResult> {
  const result = await requireAuth();

  const role = result.profile.role as UserRole;
  const permission = getPermission(role, module);

  const hasPermission =
    minLevel === 'read'
      ? permission === 'read' || permission === 'edit'
      : permission === 'edit';

  if (!hasPermission) {
    throw forbiddenResponse(
      `Your role does not have ${minLevel} access to the ${module} module.`
    );
  }

  return result;
}
