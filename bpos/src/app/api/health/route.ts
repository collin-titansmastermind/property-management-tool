import { db } from '@/lib/db';

/**
 * GET /api/health
 *
 * Diagnostic endpoint — checks database connectivity and pmt schema access.
 */
export async function GET() {
  const checks: Record<string, unknown> = {
    timestamp: new Date().toISOString(),
    dbType: typeof db,
    dbConstructor: db?.constructor?.name ?? 'unknown',
    hasProfile: 'profile' in (db ?? {}),
    dbKeys: Object.getOwnPropertyNames(db ?? {}).slice(0, 20),
    database: 'unknown',
    profileCount: null,
    sampleProfile: null,
    error: null,
  };

  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const prisma = db as any;

    // Check if profile delegate exists
    checks.profileType = typeof prisma.profile;
    checks.profileDelegateKeys = prisma.profile
      ? Object.getOwnPropertyNames(prisma.profile).slice(0, 10)
      : null;

    const count = await prisma.profile.count();
    checks.profileCount = count;
    checks.database = 'connected';

    if (count > 0) {
      const sample = await prisma.profile.findFirst({
        select: { id: true, email: true, role: true, firstName: true, lastName: true },
      });
      checks.sampleProfile = sample;
    }
  } catch (err) {
    checks.database = 'error';
    checks.error = err instanceof Error
      ? { message: err.message, stack: err.stack?.split('\n').slice(0, 5) }
      : String(err);
  }

  return Response.json(checks);
}
