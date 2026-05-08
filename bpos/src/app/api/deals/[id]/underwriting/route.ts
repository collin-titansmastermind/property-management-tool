import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { requirePermission } from '@/lib/auth/guards';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const anyDb = db as any;

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: RouteContext) {
  try {
    await requirePermission('underwriting', 'read');

    const { id } = await params;
    const dealId = parseInt(id, 10);

    if (isNaN(dealId)) {
      return Response.json(
        { data: null, error: { message: 'Invalid deal id' } },
        { status: 400 }
      );
    }

    const underwriting = await anyDb.dealUnderwriting.findUnique({
      where: { dealId },
    });

    if (!underwriting) {
      return Response.json(
        { data: null, error: { message: 'Underwriting not found for this deal' } },
        { status: 404 }
      );
    }

    return Response.json({ data: underwriting, error: null });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[GET /api/deals/[id]/underwriting]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to fetch underwriting' } },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest, { params }: RouteContext) {
  try {
    await requirePermission('underwriting', 'edit');

    const { id } = await params;
    const dealId = parseInt(id, 10);

    if (isNaN(dealId)) {
      return Response.json(
        { data: null, error: { message: 'Invalid deal id' } },
        { status: 400 }
      );
    }

    const body = await request.json();
    const { assumptions, returns, proforma, loanScenarios, outcome, notes } = body;

    if (!assumptions) {
      return Response.json(
        { data: null, error: { message: 'Missing required field: assumptions' } },
        { status: 400 }
      );
    }

    const underwriting = await anyDb.dealUnderwriting.upsert({
      where: { dealId },
      create: {
        dealId,
        assumptions,
        returns: returns ?? null,
        proforma: proforma ?? null,
        loanScenarios: loanScenarios ?? null,
        outcome: outcome ?? 'IN_PROGRESS',
        notes: notes ?? null,
      },
      update: {
        assumptions,
        returns: returns ?? null,
        proforma: proforma ?? null,
        loanScenarios: loanScenarios ?? null,
        outcome: outcome ?? 'IN_PROGRESS',
        notes: notes ?? null,
      },
    });

    return Response.json({ data: underwriting, error: null });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[PUT /api/deals/[id]/underwriting]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to upsert underwriting' } },
      { status: 500 }
    );
  }
}
