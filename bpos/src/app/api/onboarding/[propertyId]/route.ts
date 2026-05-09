import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { requirePermission } from '@/lib/auth/guards';
import { hasPropertyAccess } from '@/lib/auth/property-access';


type RouteContext = { params: Promise<{ propertyId: string }> };

export async function GET(_request: NextRequest, { params }: RouteContext) {
  try {
    const { profile } = await requirePermission('onboarding', 'read');

    const { propertyId } = await params;
    const pid = parseInt(propertyId, 10);

    if (isNaN(pid)) {
      return Response.json(
        { data: null, error: { message: 'Invalid propertyId' } },
        { status: 400 }
      );
    }

    if (!hasPropertyAccess(profile, pid)) {
      return Response.json(
        { data: null, error: { message: 'Access denied to this property' } },
        { status: 403 }
      );
    }

    const onboarding = await db.onboarding.findUnique({
      where: { propertyId: pid },
      include: { property: { select: { id: true, name: true } } },
    });

    if (!onboarding) {
      return Response.json(
        { data: null, error: { message: 'Onboarding not found for this property' } },
        { status: 404 }
      );
    }

    return Response.json({ data: onboarding, error: null });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[GET /api/onboarding/[propertyId]]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to fetch onboarding' } },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest, { params }: RouteContext) {
  try {
    const { profile } = await requirePermission('onboarding', 'edit');

    const { propertyId } = await params;
    const pid = parseInt(propertyId, 10);

    if (isNaN(pid)) {
      return Response.json(
        { data: null, error: { message: 'Invalid propertyId' } },
        { status: 400 }
      );
    }

    if (!hasPropertyAccess(profile, pid)) {
      return Response.json(
        { data: null, error: { message: 'Access denied to this property' } },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { checklist, completedPct, goLiveDate, isComplete } = body;

    if (!checklist) {
      return Response.json(
        { data: null, error: { message: 'Missing required field: checklist' } },
        { status: 400 }
      );
    }

    const onboarding = await db.onboarding.upsert({
      where: { propertyId: pid },
      create: {
        propertyId: pid,
        checklist,
        completedPct: completedPct ?? 0,
        goLiveDate: goLiveDate ? new Date(goLiveDate) : null,
        isComplete: isComplete ?? false,
      },
      update: {
        checklist,
        completedPct: completedPct !== undefined ? completedPct : undefined,
        goLiveDate: goLiveDate !== undefined ? (goLiveDate ? new Date(goLiveDate) : null) : undefined,
        isComplete: isComplete !== undefined ? isComplete : undefined,
      },
      include: { property: { select: { id: true, name: true } } },
    });

    return Response.json({ data: onboarding, error: null });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[PUT /api/onboarding/[propertyId]]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to upsert onboarding' } },
      { status: 500 }
    );
  }
}
