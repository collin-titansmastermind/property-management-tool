import { db } from '@/lib/db';

/**
 * GET /api/health
 *
 * Public health-check endpoint for uptime monitors.
 * Returns only non-sensitive operational data.
 */
export async function GET() {
  const result: Record<string, unknown> = {
    timestamp: new Date().toISOString(),
    database: 'unknown',
    profileCount: null,
  };

  try {
    const count = await db.profile.count();
    result.profileCount = count;
    result.database = 'connected';
  } catch (err) {
    result.database = 'error';
    result.error = err instanceof Error ? err.message : 'Unknown database error';
  }

  return Response.json(result);
}
