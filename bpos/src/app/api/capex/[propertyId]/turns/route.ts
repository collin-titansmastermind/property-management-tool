import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { requirePermission } from '@/lib/auth/guards';
import { hasPropertyAccess } from '@/lib/auth/property-access';


type RouteContext = { params: Promise<{ propertyId: string }> };

async function resolveCapExProjectId(propertyId: number): Promise<number | null> {
  const project = await db.capExProject.findUnique({
    where: { propertyId },
    select: { id: true },
  });
  return project?.id ?? null;
}

export async function GET(_request: NextRequest, { params }: RouteContext) {
  try {
    const { profile } = await requirePermission('capex', 'read');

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

    const capExProjectId = await resolveCapExProjectId(pid);
    if (capExProjectId === null) {
      return Response.json(
        { data: null, error: { message: 'CapEx project not found for this property' } },
        { status: 404 }
      );
    }

    const turns = await db.capExUnitTurn.findMany({
      where: { capExProjectId },
      orderBy: { createdAt: 'asc' },
    });

    return Response.json({ data: turns, error: null });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[GET /api/capex/[propertyId]/turns]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to fetch unit turns' } },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest, { params }: RouteContext) {
  try {
    const { profile } = await requirePermission('capex', 'edit');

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
    const { unitNumber, scope, budgetAmount, status } = body;

    if (!unitNumber || budgetAmount == null) {
      return Response.json(
        { data: null, error: { message: 'Missing required fields: unitNumber, budgetAmount' } },
        { status: 400 }
      );
    }

    // Ensure CapEx project exists (create if not)
    let capExProjectId = await resolveCapExProjectId(pid);
    if (capExProjectId === null) {
      const project = await db.capExProject.create({
        data: { propertyId: pid },
        select: { id: true },
      });
      capExProjectId = project.id;
    }

    const turn = await db.capExUnitTurn.create({
      data: {
        capExProjectId,
        unitNumber,
        scope: scope ?? null,
        budgetAmount: parseFloat(budgetAmount),
        status: status ?? 'planned',
      },
    });

    return Response.json({ data: turn, error: null }, { status: 201 });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[POST /api/capex/[propertyId]/turns]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to create unit turn' } },
      { status: 500 }
    );
  }
}
