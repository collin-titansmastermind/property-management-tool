import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { requirePermission } from '@/lib/auth/guards';
import { parsePagination, buildPaginationMeta } from '@/lib/pagination';


export async function GET(request: NextRequest) {
  try {
    await requirePermission('dashboard', 'read');

    const { searchParams } = request.nextUrl;
    const propertyId = searchParams.get('propertyId');
    const startMonth = searchParams.get('startMonth');
    const endMonth = searchParams.get('endMonth');
    const category = searchParams.get('category');
    const { page, limit, skip, take } = parsePagination(searchParams);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const where: Record<string, any> = {};

    if (propertyId) where.propertyId = parseInt(propertyId, 10);
    if (category) where.category = category;

    if (startMonth || endMonth) {
      where.month = {};
      if (startMonth) where.month.gte = new Date(startMonth);
      if (endMonth) where.month.lte = new Date(endMonth);
    }

    const [snapshots, total] = await Promise.all([
      db.financialSnapshot.findMany({
        where,
        include: { property: { select: { id: true, name: true } } },
        orderBy: [{ propertyId: 'asc' }, { month: 'asc' }, { accountCode: 'asc' }],
        skip,
        take,
      }),
      db.financialSnapshot.count({ where }),
    ]);

    return Response.json({ data: snapshots, pagination: buildPaginationMeta(total, page, limit), error: null });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[GET /api/financials/snapshots]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to fetch financial snapshots' } },
      { status: 500 }
    );
  }
}
