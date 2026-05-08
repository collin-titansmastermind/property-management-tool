import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { requirePermission } from '@/lib/auth/guards';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const anyDb = db as any;

export async function GET(request: NextRequest) {
  try {
    await requirePermission('dashboard', 'read');

    const { searchParams } = request.nextUrl;
    const propertyId = searchParams.get('propertyId');
    const startMonth = searchParams.get('startMonth');
    const endMonth = searchParams.get('endMonth');

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const where: Record<string, any> = {};

    if (propertyId) where.propertyId = parseInt(propertyId, 10);

    if (startMonth || endMonth) {
      where.month = {};
      if (startMonth) where.month.gte = new Date(startMonth);
      if (endMonth) where.month.lte = new Date(endMonth);
    }

    const snapshots = await anyDb.occupancySnapshot.findMany({
      where,
      include: { property: { select: { id: true, name: true, unitCount: true } } },
      orderBy: [{ propertyId: 'asc' }, { month: 'asc' }],
    });

    return Response.json({ data: snapshots, error: null });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[GET /api/occupancy]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to fetch occupancy snapshots' } },
      { status: 500 }
    );
  }
}
