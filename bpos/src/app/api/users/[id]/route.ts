import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { requirePermission } from '@/lib/auth/guards';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const anyDb = db as any;

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  try {
    await requirePermission('users', 'edit');

    const { id } = await params;

    if (!id) {
      return Response.json(
        { data: null, error: { message: 'Invalid user id' } },
        { status: 400 }
      );
    }

    const body = await request.json();
    const { firstName, lastName, role, status, propertyAccess } = body;

    const validRoles = [
      'SUPERADMIN', 'ADMIN', 'ASSET_MANAGER', 'UNDERWRITER',
      'PROPERTY_MANAGER', 'READ_ONLY', 'DASHBOARD', 'TRACKER',
    ];
    if (role !== undefined && !validRoles.includes(role)) {
      return Response.json(
        { data: null, error: { message: `Invalid role. Must be one of: ${validRoles.join(', ')}` } },
        { status: 400 }
      );
    }

    const validStatuses = ['ACTIVE', 'INVITED', 'DISABLED'];
    if (status !== undefined && !validStatuses.includes(status)) {
      return Response.json(
        { data: null, error: { message: `Invalid status. Must be one of: ${validStatuses.join(', ')}` } },
        { status: 400 }
      );
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const data: Record<string, any> = {};
    if (firstName !== undefined) data.firstName = firstName;
    if (lastName !== undefined) data.lastName = lastName;
    if (role !== undefined) data.role = role;
    if (status !== undefined) data.status = status;
    if (propertyAccess !== undefined) data.propertyAccess = propertyAccess;

    if (Object.keys(data).length === 0) {
      return Response.json(
        { data: null, error: { message: 'No fields to update' } },
        { status: 400 }
      );
    }

    const profile = await anyDb.profile.update({
      where: { id },
      data,
    });

    return Response.json({ data: profile, error: null });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[PATCH /api/users/[id]]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to update user' } },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: NextRequest, { params }: RouteContext) {
  try {
    await requirePermission('users', 'edit');

    const { id } = await params;

    if (!id) {
      return Response.json(
        { data: null, error: { message: 'Invalid user id' } },
        { status: 400 }
      );
    }

    // Soft delete — set status to DISABLED rather than deleting the auth user
    const profile = await anyDb.profile.update({
      where: { id },
      data: { status: 'DISABLED' },
    });

    return Response.json({ data: profile, error: null });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[DELETE /api/users/[id]]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to disable user' } },
      { status: 500 }
    );
  }
}
