import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { requirePermission } from '@/lib/auth/guards';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const anyDb = db as any;

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: RouteContext) {
  try {
    await requirePermission('diligence', 'read');

    const { id } = await params;
    const dealId = parseInt(id, 10);

    if (isNaN(dealId)) {
      return Response.json(
        { data: null, error: { message: 'Invalid deal id' } },
        { status: 400 }
      );
    }

    const diligence = await anyDb.dealDiligence.findUnique({
      where: { dealId },
    });

    if (!diligence) {
      return Response.json(
        { data: null, error: { message: 'Diligence not found for this deal' } },
        { status: 404 }
      );
    }

    return Response.json({ data: diligence, error: null });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[GET /api/deals/[id]/diligence]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to fetch diligence' } },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest, { params }: RouteContext) {
  try {
    await requirePermission('diligence', 'edit');

    const { id } = await params;
    const dealId = parseInt(id, 10);

    if (isNaN(dealId)) {
      return Response.json(
        { data: null, error: { message: 'Invalid deal id' } },
        { status: 400 }
      );
    }

    const body = await request.json();
    const { checklist, riskFlags, outcome, notes, completedPct } = body;

    if (!checklist) {
      return Response.json(
        { data: null, error: { message: 'Missing required field: checklist' } },
        { status: 400 }
      );
    }

    const diligence = await anyDb.dealDiligence.upsert({
      where: { dealId },
      create: {
        dealId,
        checklist,
        riskFlags: riskFlags ?? null,
        outcome: outcome ?? 'IN_PROGRESS',
        notes: notes ?? null,
        completedPct: completedPct ?? 0,
      },
      update: {
        checklist,
        riskFlags: riskFlags ?? null,
        outcome: outcome ?? 'IN_PROGRESS',
        notes: notes ?? null,
        completedPct: completedPct !== undefined ? completedPct : undefined,
      },
    });

    return Response.json({ data: diligence, error: null });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[PUT /api/deals/[id]/diligence]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to upsert diligence' } },
      { status: 500 }
    );
  }
}
