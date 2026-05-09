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

    const exteriorItems = await db.capExExteriorItem.findMany({
      where: { capExProjectId },
      orderBy: { createdAt: 'asc' },
    });

    return Response.json({ data: exteriorItems, error: null });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[GET /api/capex/[propertyId]/exterior]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to fetch exterior items' } },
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
    const { category, description, budgetAmount, vendor, status } = body;

    if (!category || !description || budgetAmount == null) {
      return Response.json(
        { data: null, error: { message: 'Missing required fields: category, description, budgetAmount' } },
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

    const item = await db.capExExteriorItem.create({
      data: {
        capExProjectId,
        category,
        description,
        budgetAmount: parseFloat(budgetAmount),
        vendor: vendor ?? null,
        status: status ?? 'planned',
      },
    });

    return Response.json({ data: item, error: null }, { status: 201 });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[POST /api/capex/[propertyId]/exterior]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to create exterior item' } },
      { status: 500 }
    );
  }
}
