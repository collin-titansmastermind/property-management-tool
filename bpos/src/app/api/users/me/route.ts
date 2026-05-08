import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth/guards';

/**
 * GET /api/users/me
 *
 * Returns the current user's BPOS profile.
 * Used by the useUser() hook on the client.
 *
 * Responses:
 *   200  { data: ProfileRecord }
 *   401  { data: null, error: { message: "Unauthorized" } }
 */
export async function GET(): Promise<NextResponse> {
  const result = await getAuthUser();

  if (!result) {
    return NextResponse.json(
      { data: null, error: { message: 'Unauthorized' } },
      { status: 401 }
    );
  }

  return NextResponse.json({ data: result.profile });
}
