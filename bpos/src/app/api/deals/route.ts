import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { requireAuth, requirePermission } from '@/lib/auth/guards';
import { parsePagination, buildPaginationMeta } from '@/lib/pagination';


export async function GET(request: NextRequest) {
  try {
    await requirePermission('screening', 'read');

    const { searchParams } = request.nextUrl;
    const { page, limit, skip, take } = parsePagination(searchParams);
    const phase = searchParams.get('phase');
    const propertyId = searchParams.get('propertyId');
    const search = searchParams.get('search');

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const where: Record<string, any> = {};

    if (phase) where.phase = phase;
    if (propertyId) where.propertyId = parseInt(propertyId, 10);
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { address: { contains: search, mode: 'insensitive' } },
        { city: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      db.deal.findMany({
        where,
        include: {
          property: true,
          screening: true,
          underwriting: true,
          diligence: true,
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take,
      }),
      db.deal.count({ where }),
    ]);

    return Response.json({ data: items, pagination: buildPaginationMeta(total, page, limit), error: null });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[GET /api/deals]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to fetch deals' } },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    await requirePermission('screening', 'edit');

    const body = await request.json();
    const { propertyId, name, address, city, state, unitCount, askingPrice, notes } = body;

    if (!propertyId || !name) {
      return Response.json(
        { data: null, error: { message: 'Missing required fields: propertyId, name' } },
        { status: 400 }
      );
    }

    const deal = await db.deal.create({
      data: {
        propertyId: parseInt(propertyId, 10),
        name,
        address: address ?? null,
        city: city ?? null,
        state: state ?? null,
        unitCount: unitCount ? parseInt(unitCount, 10) : null,
        askingPrice: askingPrice ? parseFloat(askingPrice) : null,
        notes: notes ?? null,
        phase: 'SCREENING',
      },
      include: {
        property: true,
        screening: true,
        underwriting: true,
        diligence: true,
      },
    });

    return Response.json({ data: deal, error: null }, { status: 201 });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[POST /api/deals]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to create deal' } },
      { status: 500 }
    );
  }
}
