import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { requireAuth, requirePermission } from '@/lib/auth/guards';
import { hasPropertyAccess } from '@/lib/auth/property-access';


type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  try {
    const { profile } = await requirePermission('tracking', 'edit');

    const { id } = await params;
    const propertyId = parseInt(id, 10);

    if (isNaN(propertyId)) {
      return Response.json(
        { data: null, error: { message: 'Invalid property id' } },
        { status: 400 }
      );
    }

    if (!hasPropertyAccess(profile, propertyId)) {
      return Response.json(
        { data: null, error: { message: 'Access denied to this property' } },
        { status: 403 }
      );
    }

    const body = await request.json();
    const {
      name,
      address,
      city,
      state,
      zip,
      type,
      unitCount,
      yearBuilt,
      sqft,
      propertyGroupId,
      isActive,
    } = body;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const data: Record<string, any> = {};
    if (name !== undefined) data.name = name;
    if (address !== undefined) data.address = address;
    if (city !== undefined) data.city = city;
    if (state !== undefined) data.state = state;
    if (zip !== undefined) data.zip = zip;
    if (type !== undefined) data.type = type;
    if (unitCount !== undefined) data.unitCount = parseInt(unitCount, 10);
    if (yearBuilt !== undefined) data.yearBuilt = yearBuilt ? parseInt(yearBuilt, 10) : null;
    if (sqft !== undefined) data.sqft = sqft ? parseInt(sqft, 10) : null;
    if (propertyGroupId !== undefined) data.propertyGroupId = propertyGroupId ? parseInt(propertyGroupId, 10) : null;
    if (isActive !== undefined) data.isActive = isActive;

    const property = await db.property.update({
      where: { id: propertyId },
      data,
      include: { propertyGroup: true },
    });

    return Response.json({ data: property, error: null });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[PATCH /api/properties/[id]]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to update property' } },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: NextRequest, { params }: RouteContext) {
  try {
    const { profile } = await requireAuth();

    if (profile.role !== 'SUPERADMIN' && profile.role !== 'ADMIN') {
      return Response.json(
        { data: null, error: { message: 'Only admins can delete properties' } },
        { status: 403 }
      );
    }

    const { id } = await params;
    const propertyId = parseInt(id, 10);

    if (isNaN(propertyId)) {
      return Response.json(
        { data: null, error: { message: 'Invalid property id' } },
        { status: 400 }
      );
    }

    if (!hasPropertyAccess(profile, propertyId)) {
      return Response.json(
        { data: null, error: { message: 'Access denied to this property' } },
        { status: 403 }
      );
    }

    // Soft delete
    const property = await db.property.update({
      where: { id: propertyId },
      data: { isActive: false },
    });

    return Response.json({ data: property, error: null });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[DELETE /api/properties/[id]]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to delete property' } },
      { status: 500 }
    );
  }
}
