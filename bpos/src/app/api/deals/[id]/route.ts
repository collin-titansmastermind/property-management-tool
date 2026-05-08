import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { requirePermission } from '@/lib/auth/guards';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const anyDb = db as any;

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: RouteContext) {
  try {
    await requirePermission('screening', 'read');

    const { id } = await params;
    const dealId = parseInt(id, 10);

    if (isNaN(dealId)) {
      return Response.json(
        { data: null, error: { message: 'Invalid deal id' } },
        { status: 400 }
      );
    }

    const deal = await anyDb.deal.findUnique({
      where: { id: dealId },
      include: {
        property: true,
        screening: true,
        underwriting: true,
        diligence: true,
      },
    });

    if (!deal) {
      return Response.json(
        { data: null, error: { message: 'Deal not found' } },
        { status: 404 }
      );
    }

    return Response.json({ data: deal, error: null });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[GET /api/deals/[id]]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to fetch deal' } },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  try {
    await requirePermission('screening', 'edit');

    const { id } = await params;
    const dealId = parseInt(id, 10);

    if (isNaN(dealId)) {
      return Response.json(
        { data: null, error: { message: 'Invalid deal id' } },
        { status: 400 }
      );
    }

    const body = await request.json();
    const { name, address, city, state, unitCount, askingPrice, notes, phase } = body;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const data: Record<string, any> = {};
    if (name !== undefined) data.name = name;
    if (address !== undefined) data.address = address;
    if (city !== undefined) data.city = city;
    if (state !== undefined) data.state = state;
    if (unitCount !== undefined) data.unitCount = unitCount ? parseInt(unitCount, 10) : null;
    if (askingPrice !== undefined) data.askingPrice = askingPrice ? parseFloat(askingPrice) : null;
    if (notes !== undefined) data.notes = notes;
    if (phase !== undefined) data.phase = phase;

    const deal = await anyDb.deal.update({
      where: { id: dealId },
      data,
      include: {
        property: true,
        screening: true,
        underwriting: true,
        diligence: true,
      },
    });

    return Response.json({ data: deal, error: null });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[PATCH /api/deals/[id]]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to update deal' } },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: NextRequest, { params }: RouteContext) {
  try {
    await requirePermission('screening', 'edit');

    const { id } = await params;
    const dealId = parseInt(id, 10);

    if (isNaN(dealId)) {
      return Response.json(
        { data: null, error: { message: 'Invalid deal id' } },
        { status: 400 }
      );
    }

    // Delete cascades to screening, underwriting, diligence via Prisma
    await anyDb.deal.delete({ where: { id: dealId } });

    return Response.json({ data: { id: dealId }, error: null });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[DELETE /api/deals/[id]]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to delete deal' } },
      { status: 500 }
    );
  }
}
