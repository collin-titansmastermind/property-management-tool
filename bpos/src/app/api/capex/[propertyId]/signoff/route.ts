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
    const { department, notes } = body;

    if (!department) {
      return Response.json(
        { data: null, error: { message: 'Missing required field: department' } },
        { status: 400 }
      );
    }

    const capExProjectId = await resolveCapExProjectId(pid);
    if (capExProjectId === null) {
      return Response.json(
        { data: null, error: { message: 'CapEx project not found for this property' } },
        { status: 404 }
      );
    }

    const signoff = await db.capExSignoff.create({
      data: {
        capExProjectId,
        signedBy: profile.id,
        department,
        notes: notes ?? null,
      },
      include: {
        signedByProfile: { select: { id: true, firstName: true, lastName: true } },
      },
    });

    return Response.json({ data: signoff, error: null }, { status: 201 });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[POST /api/capex/[propertyId]/signoff]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to create sign-off' } },
      { status: 500 }
    );
  }
}
