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
    const year = searchParams.get('year');

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const where: Record<string, any> = {};
    if (propertyId) where.propertyId = parseInt(propertyId, 10);
    if (year) where.year = parseInt(year, 10);

    const noiHistory = await anyDb.noiHistory.findMany({
      where,
      include: { property: { select: { id: true, name: true } } },
      orderBy: [{ year: 'asc' }, { month: 'asc' }],
    });

    return Response.json({ data: noiHistory, error: null });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[GET /api/financials/noi]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to fetch NOI history' } },
      { status: 500 }
    );
  }
}
