import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { requirePermission } from '@/lib/auth/guards';
import { hasPropertyAccess } from '@/lib/auth/property-access';


type RouteContext = { params: Promise<{ propertyId: string }> };

export async function POST(request: NextRequest, { params }: RouteContext) {
  try {
    const { profile } = await requirePermission('planlock', 'edit');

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
    const { reason, changes } = body;

    if (!reason || !changes) {
      return Response.json(
        { data: null, error: { message: 'Missing required fields: reason, changes' } },
        { status: 400 }
      );
    }

    const planLock = await db.planLock.findUnique({
      where: { propertyId: pid },
    });

    if (!planLock) {
      return Response.json(
        { data: null, error: { message: 'Plan lock not found for this property' } },
        { status: 404 }
      );
    }

    if (planLock.state === 'DRAFT' || planLock.state === 'PENDING') {
      return Response.json(
        { data: null, error: { message: 'Plan must be locked before requesting an amendment' } },
        { status: 422 }
      );
    }

    // Create the amendment record and transition state to AMENDED
    await db.amendment.create({
      data: {
        planLockId: planLock.id,
        requestedBy: profile.id,
        reason,
        changes,
      },
    });

    const updated = await db.planLock.update({
      where: { id: planLock.id },
      data: { state: 'AMENDED' },
      include: {
        gates: { orderBy: { order: 'asc' } },
        approvals: true,
        budgets: true,
        amendments: {
          include: {
            requestedByProfile: { select: { id: true, firstName: true, lastName: true } },
          },
          orderBy: { createdAt: 'desc' },
        },
        lockedByProfile: { select: { id: true, firstName: true, lastName: true } },
      },
    });

    return Response.json({ data: updated, error: null });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[POST /api/planlock/[propertyId]/amend]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to create amendment' } },
      { status: 500 }
    );
  }
}
