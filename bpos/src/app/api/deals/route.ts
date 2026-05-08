import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { requireAuth, requirePermission } from '@/lib/auth/guards';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const anyDb = db as any;

export async function GET(request: NextRequest) {
  try {
    await requirePermission('screening', 'read');

    const { searchParams } = request.nextUrl;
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

    const deals = await anyDb.deal.findMany({
      where,
      include: {
        property: true,
        screening: true,
        underwriting: true,
        diligence: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return Response.json({ data: deals, error: null });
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

    const deal = await anyDb.deal.create({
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
