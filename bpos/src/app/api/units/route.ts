import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { requirePermission } from '@/lib/auth/guards';
import { parsePagination, buildPaginationMeta } from '@/lib/pagination';


export async function GET(request: NextRequest) {
  try {
    await requirePermission('tracking', 'read');

    const { searchParams } = request.nextUrl;
    const propertyId = searchParams.get('propertyId');
    const isOccupied = searchParams.get('isOccupied');
    const { page, limit, skip, take } = parsePagination(searchParams);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const where: Record<string, any> = {};
    if (propertyId) where.propertyId = parseInt(propertyId, 10);
    if (isOccupied !== null) where.isOccupied = isOccupied !== 'false';

    const [units, total] = await Promise.all([
      db.rentalUnit.findMany({
        where,
        include: {
          property: { select: { id: true, name: true } },
          leases: {
            where: { isActive: true },
            orderBy: { leaseEnd: 'desc' },
            take: 1,
          },
        },
        orderBy: [{ propertyId: 'asc' }, { unitNumber: 'asc' }],
        skip,
        take,
      }),
      db.rentalUnit.count({ where }),
    ]);

    return Response.json({ data: units, pagination: buildPaginationMeta(total, page, limit), error: null });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[GET /api/units]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to fetch units' } },
      { status: 500 }
    );
  }
}
