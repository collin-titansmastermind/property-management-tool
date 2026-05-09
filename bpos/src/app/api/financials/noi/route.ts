import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { requirePermission } from '@/lib/auth/guards';
import { parsePagination, buildPaginationMeta } from '@/lib/pagination';


export async function GET(request: NextRequest) {
  try {
    await requirePermission('dashboard', 'read');

    const { searchParams } = request.nextUrl;
    const propertyId = searchParams.get('propertyId');
    const year = searchParams.get('year');
    const { page, limit, skip, take } = parsePagination(searchParams);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const where: Record<string, any> = {};
    if (propertyId) where.propertyId = parseInt(propertyId, 10);
    if (year) where.year = parseInt(year, 10);

    const [noiHistory, total] = await Promise.all([
      db.noiHistory.findMany({
        where,
        include: { property: { select: { id: true, name: true } } },
        orderBy: [{ year: 'asc' }, { month: 'asc' }],
        skip,
        take,
      }),
      db.noiHistory.count({ where }),
    ]);

    return Response.json({ data: noiHistory, pagination: buildPaginationMeta(total, page, limit), error: null });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[GET /api/financials/noi]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to fetch NOI history' } },
      { status: 500 }
    );
  }
}
