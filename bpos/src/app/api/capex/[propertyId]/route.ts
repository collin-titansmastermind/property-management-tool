import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { requirePermission } from '@/lib/auth/guards';
import { hasPropertyAccess } from '@/lib/auth/property-access';


type RouteContext = { params: Promise<{ propertyId: string }> };

const CAPEX_INCLUDE = {
  unitTurns: { orderBy: { createdAt: 'asc' as const } },
  exteriorItems: { orderBy: { createdAt: 'asc' as const } },
  photos: {
    orderBy: { createdAt: 'desc' as const },
    include: {
      uploadedByProfile: { select: { id: true, firstName: true, lastName: true } },
    },
  },
  signoffs: {
    orderBy: { signedAt: 'desc' as const },
    include: {
      signedByProfile: { select: { id: true, firstName: true, lastName: true } },
    },
  },
};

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

    const capexProject = await db.capExProject.findUnique({
      where: { propertyId: pid },
      include: CAPEX_INCLUDE,
    });

    if (!capexProject) {
      return Response.json(
        { data: null, error: { message: 'CapEx project not found for this property' } },
        { status: 404 }
      );
    }

    return Response.json({ data: capexProject, error: null });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[GET /api/capex/[propertyId]]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to fetch CapEx project' } },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest, { params }: RouteContext) {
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
    const { totalBudget, totalSpent, notes } = body;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const data: Record<string, any> = {};
    if (totalBudget !== undefined) data.totalBudget = parseFloat(totalBudget);
    if (totalSpent !== undefined) data.totalSpent = parseFloat(totalSpent);
    if (notes !== undefined) data.notes = notes;

    const capexProject = await db.capExProject.upsert({
      where: { propertyId: pid },
      create: {
        propertyId: pid,
        totalBudget: totalBudget ? parseFloat(totalBudget) : 0,
        totalSpent: totalSpent ? parseFloat(totalSpent) : 0,
        notes: notes ?? null,
      },
      update: data,
      include: CAPEX_INCLUDE,
    });

    return Response.json({ data: capexProject, error: null });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[PUT /api/capex/[propertyId]]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to update CapEx project' } },
      { status: 500 }
    );
  }
}
