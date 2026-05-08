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

    const screening = await anyDb.dealScreening.findUnique({
      where: { dealId },
    });

    if (!screening) {
      return Response.json(
        { data: null, error: { message: 'Screening not found for this deal' } },
        { status: 404 }
      );
    }

    return Response.json({ data: screening, error: null });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[GET /api/deals/[id]/screening]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to fetch screening' } },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest, { params }: RouteContext) {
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
    const { criteria, outcome, notes } = body;

    if (!criteria) {
      return Response.json(
        { data: null, error: { message: 'Missing required field: criteria' } },
        { status: 400 }
      );
    }

    const screening = await anyDb.dealScreening.upsert({
      where: { dealId },
      create: {
        dealId,
        criteria,
        outcome: outcome ?? 'IN_PROGRESS',
        notes: notes ?? null,
        scoredAt: outcome && outcome !== 'IN_PROGRESS' ? new Date() : null,
      },
      update: {
        criteria,
        outcome: outcome ?? 'IN_PROGRESS',
        notes: notes ?? null,
        scoredAt: outcome && outcome !== 'IN_PROGRESS' ? new Date() : undefined,
      },
    });

    return Response.json({ data: screening, error: null });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[PUT /api/deals/[id]/screening]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to upsert screening' } },
      { status: 500 }
    );
  }
}
