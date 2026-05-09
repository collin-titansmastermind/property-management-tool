import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { requirePermission } from '@/lib/auth/guards';
import { hasPropertyAccess } from '@/lib/auth/property-access';


type RouteContext = { params: Promise<{ propertyId: string }> };

const PLAN_LOCK_INCLUDE = {
  gates: { orderBy: { order: 'asc' as const } },
  approvals: true,
  budgets: true,
  amendments: {
    include: {
      requestedByProfile: { select: { id: true, firstName: true, lastName: true } },
    },
    orderBy: { createdAt: 'desc' as const },
  },
  lockedByProfile: { select: { id: true, firstName: true, lastName: true } },
};

export async function GET(_request: NextRequest, { params }: RouteContext) {
  try {
    const { profile } = await requirePermission('planlock', 'read');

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

    const planLock = await db.planLock.findUnique({
      where: { propertyId: pid },
      include: PLAN_LOCK_INCLUDE,
    });

    if (!planLock) {
      return Response.json(
        { data: null, error: { message: 'Plan lock not found for this property' } },
        { status: 404 }
      );
    }

    return Response.json({ data: planLock, error: null });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[GET /api/planlock/[propertyId]]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to fetch plan lock' } },
      { status: 500 }
    );
  }
}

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
    const { gates, budgets } = body;

    // Check if a plan lock already exists
    const existing = await db.planLock.findUnique({ where: { propertyId: pid } });
    if (existing) {
      return Response.json(
        { data: null, error: { message: 'Plan lock already exists for this property' } },
        { status: 409 }
      );
    }

    const planLock = await db.planLock.create({
      data: {
        propertyId: pid,
        state: 'DRAFT',
        gates: gates
          ? {
              create: gates.map((g: { name: string; description?: string; order: number }) => ({
                name: g.name,
                description: g.description ?? null,
                order: g.order,
              })),
            }
          : undefined,
        budgets: budgets
          ? {
              create: budgets.map(
                (b: { year: number; lines: unknown; totalIncome?: number; totalExpense?: number; noi?: number }) => ({
                  year: b.year,
                  lines: b.lines,
                  totalIncome: b.totalIncome ?? null,
                  totalExpense: b.totalExpense ?? null,
                  noi: b.noi ?? null,
                })
              ),
            }
          : undefined,
      },
      include: PLAN_LOCK_INCLUDE,
    });

    return Response.json({ data: planLock, error: null }, { status: 201 });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[POST /api/planlock/[propertyId]]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to create plan lock' } },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest, { params }: RouteContext) {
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
    const { state } = body;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const data: Record<string, any> = {};
    if (state !== undefined) data.state = state;

    const planLock = await db.planLock.update({
      where: { propertyId: pid },
      data,
      include: PLAN_LOCK_INCLUDE,
    });

    return Response.json({ data: planLock, error: null });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[PUT /api/planlock/[propertyId]]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to update plan lock' } },
      { status: 500 }
    );
  }
}
