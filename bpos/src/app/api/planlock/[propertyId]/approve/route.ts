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
    const { department, notes } = body;

    if (!department) {
      return Response.json(
        { data: null, error: { message: 'Missing required field: department' } },
        { status: 400 }
      );
    }

    // Fetch the plan lock for this property
    const planLock = await db.planLock.findUnique({
      where: { propertyId: pid },
      include: {
        gates: true,
        approvals: true,
      },
    });

    if (!planLock) {
      return Response.json(
        { data: null, error: { message: 'Plan lock not found for this property' } },
        { status: 404 }
      );
    }

    if (planLock.state === 'LOCKED') {
      return Response.json(
        { data: null, error: { message: 'Plan lock is already locked' } },
        { status: 422 }
      );
    }

    const now = new Date();

    // Upsert the approval for this department
    const existingApproval = planLock.approvals.find(
      (a: { department: string }) => a.department === department
    );

    if (existingApproval) {
      await db.planLockApproval.update({
        where: { id: existingApproval.id },
        data: {
          isApproved: true,
          approvedAt: now,
          approvedBy: profile.id,
          notes: notes ?? null,
        },
      });
    } else {
      await db.planLockApproval.create({
        data: {
          planLockId: planLock.id,
          department,
          isApproved: true,
          approvedAt: now,
          approvedBy: profile.id,
          notes: notes ?? null,
        },
      });
    }

    // Reload approvals to check if all are done
    const updatedApprovals = await db.planLockApproval.findMany({
      where: { planLockId: planLock.id },
    });

    const allGatesComplete = planLock.gates.every((g: { isComplete: boolean }) => g.isComplete);
    const allApprovalsComplete = updatedApprovals.every(
      (a: { isApproved: boolean }) => a.isApproved
    );

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const planLockUpdateData: Record<string, any> = {};

    if (allGatesComplete && allApprovalsComplete) {
      planLockUpdateData.state = 'LOCKED';
      planLockUpdateData.lockedAt = now;
      planLockUpdateData.lockedBy = profile.id;
    }

    const updated = await db.planLock.update({
      where: { id: planLock.id },
      data: Object.keys(planLockUpdateData).length > 0 ? planLockUpdateData : {},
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
    console.error('[POST /api/planlock/[propertyId]/approve]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to approve plan lock department' } },
      { status: 500 }
    );
  }
}
