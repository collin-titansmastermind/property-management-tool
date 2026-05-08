import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { requireAuth, requirePermission } from '@/lib/auth/guards';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const anyDb = db as any;

const SINGLETON_ID = 1;

const DEFAULT_THRESHOLDS = {
  noiMissPct: 10,
  occupancyMin: 90,
  expensePacePct: 15,
  capexHitPct: 20,
  unitRentBelowPct: 10,
  collectionsMin: 95,
  cfNegativeMonths: 2,
};

export async function GET() {
  try {
    await requireAuth();

    let thresholds = await anyDb.alertThreshold.findUnique({
      where: { id: SINGLETON_ID },
    });

    // Auto-create the singleton row with defaults if it doesn't exist
    if (!thresholds) {
      thresholds = await anyDb.alertThreshold.create({
        data: { id: SINGLETON_ID, ...DEFAULT_THRESHOLDS },
      });
    }

    return Response.json({ data: thresholds, error: null });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[GET /api/alerts/thresholds]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to fetch alert thresholds' } },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    await requirePermission('dashboard', 'edit');

    const body = await request.json();
    const {
      noiMissPct,
      occupancyMin,
      expensePacePct,
      capexHitPct,
      unitRentBelowPct,
      collectionsMin,
      cfNegativeMonths,
    } = body;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const data: Record<string, any> = {};
    if (noiMissPct !== undefined) data.noiMissPct = parseFloat(noiMissPct);
    if (occupancyMin !== undefined) data.occupancyMin = parseFloat(occupancyMin);
    if (expensePacePct !== undefined) data.expensePacePct = parseFloat(expensePacePct);
    if (capexHitPct !== undefined) data.capexHitPct = parseFloat(capexHitPct);
    if (unitRentBelowPct !== undefined) data.unitRentBelowPct = parseFloat(unitRentBelowPct);
    if (collectionsMin !== undefined) data.collectionsMin = parseFloat(collectionsMin);
    if (cfNegativeMonths !== undefined) data.cfNegativeMonths = parseInt(cfNegativeMonths, 10);

    const thresholds = await anyDb.alertThreshold.upsert({
      where: { id: SINGLETON_ID },
      create: { id: SINGLETON_ID, ...DEFAULT_THRESHOLDS, ...data },
      update: data,
    });

    return Response.json({ data: thresholds, error: null });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[PUT /api/alerts/thresholds]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to update alert thresholds' } },
      { status: 500 }
    );
  }
}
