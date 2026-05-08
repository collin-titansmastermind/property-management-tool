import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { requirePermission } from '@/lib/auth/guards';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const anyDb = db as any;

type RouteContext = { params: Promise<{ id: string }> };

const PHASE_ORDER = ['SCREENING', 'UNDERWRITING', 'DILIGENCE', 'ONBOARDING', 'CLOSED'] as const;
type DealPhase = (typeof PHASE_ORDER)[number] | 'DEAD';

function nextPhase(current: string): DealPhase | null {
  const idx = PHASE_ORDER.indexOf(current as (typeof PHASE_ORDER)[number]);
  if (idx === -1 || idx === PHASE_ORDER.length - 1) return null;
  return PHASE_ORDER[idx + 1];
}

export async function POST(request: NextRequest, { params }: RouteContext) {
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
    // Allow explicit override to DEAD
    const targetPhase: string | undefined = body?.phase;

    const deal = await anyDb.deal.findUnique({
      where: { id: dealId },
      select: { id: true, phase: true },
    });

    if (!deal) {
      return Response.json(
        { data: null, error: { message: 'Deal not found' } },
        { status: 404 }
      );
    }

    if (deal.phase === 'CLOSED') {
      return Response.json(
        { data: null, error: { message: 'Deal is already closed' } },
        { status: 422 }
      );
    }

    if (deal.phase === 'DEAD') {
      return Response.json(
        { data: null, error: { message: 'Dead deals cannot be advanced' } },
        { status: 422 }
      );
    }

    let newPhase: DealPhase | null;

    if (targetPhase === 'DEAD') {
      newPhase = 'DEAD';
    } else {
      newPhase = nextPhase(deal.phase);
      if (!newPhase) {
        return Response.json(
          { data: null, error: { message: 'No next phase available' } },
          { status: 422 }
        );
      }
    }

    const updated = await anyDb.deal.update({
      where: { id: dealId },
      data: { phase: newPhase },
      include: {
        property: true,
        screening: true,
        underwriting: true,
        diligence: true,
      },
    });

    return Response.json({ data: updated, error: null });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[POST /api/deals/[id]/advance]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to advance deal' } },
      { status: 500 }
    );
  }
}
