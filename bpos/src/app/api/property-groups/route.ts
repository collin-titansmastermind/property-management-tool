import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { requireAuth, requirePermission } from '@/lib/auth/guards';
import { parsePagination, buildPaginationMeta } from '@/lib/pagination';


export async function GET(request: NextRequest) {
  try {
    await requireAuth();

    const { searchParams } = request.nextUrl;
    const { page, limit, skip, take } = parsePagination(searchParams);

    const where = {};

    const [groups, total] = await Promise.all([
      db.propertyGroup.findMany({
        where,
        include: {
          _count: {
            select: { properties: true },
          },
        },
        orderBy: { name: 'asc' },
        skip,
        take,
      }),
      db.propertyGroup.count({ where }),
    ]);

    return Response.json({ data: groups, pagination: buildPaginationMeta(total, page, limit), error: null });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[GET /api/property-groups]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to fetch property groups' } },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    await requirePermission('tracking', 'edit');

    const body = await request.json();
    const { name, description } = body;

    if (!name) {
      return Response.json(
        { data: null, error: { message: 'Missing required field: name' } },
        { status: 400 }
      );
    }

    const group = await db.propertyGroup.create({
      data: { name, description: description ?? null },
    });

    return Response.json({ data: group, error: null }, { status: 201 });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[POST /api/property-groups]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to create property group' } },
      { status: 500 }
    );
  }
}
