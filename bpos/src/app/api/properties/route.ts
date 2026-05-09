import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { requireAuth, requirePermission } from '@/lib/auth/guards';
import { getPropertyFilter } from '@/lib/auth/property-access';
import { parsePagination, buildPaginationMeta } from '@/lib/pagination';


export async function GET(request: NextRequest) {
  try {
    const { profile } = await requireAuth();

    const { searchParams } = request.nextUrl;
    const { page, limit, skip, take } = parsePagination(searchParams);
    const groupId = searchParams.get('groupId');
    const type = searchParams.get('type');
    const isActive = searchParams.get('isActive');
    const search = searchParams.get('search');

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const where: Record<string, any> = {};

    if (groupId) where.propertyGroupId = parseInt(groupId, 10);
    if (type) where.type = type;
    if (isActive !== null) where.isActive = isActive !== 'false';
    else where.isActive = true; // default to active only

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { address: { contains: search, mode: 'insensitive' } },
        { city: { contains: search, mode: 'insensitive' } },
      ];
    }

    Object.assign(where, getPropertyFilter(profile));

    const [items, total] = await Promise.all([
      db.property.findMany({
        where,
        include: {
          propertyGroup: true,
        },
        orderBy: { name: 'asc' },
        skip,
        take,
      }),
      db.property.count({ where }),
    ]);

    return Response.json({ data: items, pagination: buildPaginationMeta(total, page, limit), error: null });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[GET /api/properties]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to fetch properties' } },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    await requirePermission('tracking', 'edit');

    const body = await request.json();
    const {
      name,
      address,
      city,
      state,
      zip,
      type,
      unitCount,
      yearBuilt,
      sqft,
      propertyGroupId,
    } = body;

    if (!name || !address || !city || !state || !zip || !type || !unitCount) {
      return Response.json(
        { data: null, error: { message: 'Missing required fields: name, address, city, state, zip, type, unitCount' } },
        { status: 400 }
      );
    }

    // Generate a unique supabaseId for external integration
    const supabaseId = `prop_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;

    const property = await db.property.create({
      data: {
        supabaseId,
        name,
        address,
        city,
        state,
        zip,
        type,
        unitCount: parseInt(unitCount, 10),
        yearBuilt: yearBuilt ? parseInt(yearBuilt, 10) : null,
        sqft: sqft ? parseInt(sqft, 10) : null,
        propertyGroupId: propertyGroupId ? parseInt(propertyGroupId, 10) : null,
      },
      include: {
        propertyGroup: true,
      },
    });

    return Response.json({ data: property, error: null }, { status: 201 });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[POST /api/properties]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to create property' } },
      { status: 500 }
    );
  }
}
