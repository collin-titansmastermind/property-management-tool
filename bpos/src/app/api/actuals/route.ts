import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { requirePermission } from '@/lib/auth/guards';
import { parsePagination, buildPaginationMeta } from '@/lib/pagination';


export async function GET(request: NextRequest) {
  try {
    await requirePermission('tracking', 'read');

    const { searchParams } = request.nextUrl;
    const { page, limit, skip, take } = parsePagination(searchParams);
    const propertyId = searchParams.get('propertyId');
    const year = searchParams.get('year');
    const month = searchParams.get('month');

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const where: Record<string, any> = {};
    if (propertyId) where.propertyId = parseInt(propertyId, 10);
    if (year) where.year = parseInt(year, 10);
    if (month) where.month = parseInt(month, 10);

    const [items, total] = await Promise.all([
      db.actual.findMany({
        where,
        include: { property: { select: { id: true, name: true } } },
        orderBy: [{ year: 'desc' }, { month: 'desc' }],
        skip,
        take,
      }),
      db.actual.count({ where }),
    ]);

    return Response.json({ data: items, pagination: buildPaginationMeta(total, page, limit), error: null });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[GET /api/actuals]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to fetch actuals' } },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    await requirePermission('tracking', 'edit');

    const body = await request.json();
    const { propertyId, year, month, values } = body;

    if (!propertyId || !year || !month || !values) {
      return Response.json(
        { data: null, error: { message: 'Missing required fields: propertyId, year, month, values' } },
        { status: 400 }
      );
    }

    const monthNum = parseInt(month, 10);
    if (monthNum < 1 || monthNum > 12) {
      return Response.json(
        { data: null, error: { message: 'month must be between 1 and 12' } },
        { status: 400 }
      );
    }

    const actual = await db.actual.upsert({
      where: {
        propertyId_year_month: {
          propertyId: parseInt(propertyId, 10),
          year: parseInt(year, 10),
          month: monthNum,
        },
      },
      create: {
        propertyId: parseInt(propertyId, 10),
        year: parseInt(year, 10),
        month: monthNum,
        values,
      },
      update: { values },
      include: { property: { select: { id: true, name: true } } },
    });

    return Response.json({ data: actual, error: null }, { status: 201 });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[POST /api/actuals]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to upsert actual' } },
      { status: 500 }
    );
  }
}
