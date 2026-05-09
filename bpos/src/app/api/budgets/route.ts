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

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const where: Record<string, any> = {};
    if (propertyId) where.propertyId = parseInt(propertyId, 10);
    if (year) where.year = parseInt(year, 10);

    const [items, total] = await Promise.all([
      db.budget.findMany({
        where,
        include: { property: { select: { id: true, name: true } } },
        orderBy: [{ propertyId: 'asc' }, { year: 'desc' }],
        skip,
        take,
      }),
      db.budget.count({ where }),
    ]);

    return Response.json({ data: items, pagination: buildPaginationMeta(total, page, limit), error: null });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[GET /api/budgets]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to fetch budgets' } },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    await requirePermission('tracking', 'edit');

    const body = await request.json();
    const { propertyId, year, lines, totalIncome, totalExpense, noi } = body;

    if (!propertyId || !year || !lines) {
      return Response.json(
        { data: null, error: { message: 'Missing required fields: propertyId, year, lines' } },
        { status: 400 }
      );
    }

    const budget = await db.budget.create({
      data: {
        propertyId: parseInt(propertyId, 10),
        year: parseInt(year, 10),
        lines,
        totalIncome: totalIncome != null ? parseFloat(totalIncome) : null,
        totalExpense: totalExpense != null ? parseFloat(totalExpense) : null,
        noi: noi != null ? parseFloat(noi) : null,
      },
      include: { property: { select: { id: true, name: true } } },
    });

    return Response.json({ data: budget, error: null }, { status: 201 });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[POST /api/budgets]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to create budget' } },
      { status: 500 }
    );
  }
}
