import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { requirePermission } from '@/lib/auth/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { parsePagination, buildPaginationMeta } from '@/lib/pagination';


export async function GET(request: NextRequest) {
  try {
    await requirePermission('users', 'edit');

    const { searchParams } = request.nextUrl;
    const { page, limit, skip, take } = parsePagination(searchParams);

    const [items, total] = await Promise.all([
      db.profile.findMany({
        orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
        skip,
        take,
      }),
      db.profile.count(),
    ]);

    return Response.json({ data: items, pagination: buildPaginationMeta(total, page, limit), error: null });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[GET /api/users]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to fetch users' } },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    await requirePermission('users', 'edit');

    const body = await request.json();
    const { email, firstName, lastName, role, propertyAccess } = body;

    if (!email || !firstName || !lastName || !role) {
      return Response.json(
        { data: null, error: { message: 'Missing required fields: email, firstName, lastName, role' } },
        { status: 400 }
      );
    }

    // Validate role
    const validRoles = [
      'SUPERADMIN', 'ADMIN', 'ASSET_MANAGER', 'UNDERWRITER',
      'PROPERTY_MANAGER', 'READ_ONLY', 'DASHBOARD', 'TRACKER',
    ];
    if (!validRoles.includes(role)) {
      return Response.json(
        { data: null, error: { message: `Invalid role. Must be one of: ${validRoles.join(', ')}` } },
        { status: 400 }
      );
    }

    // Create Supabase auth user and send invite email (requires service_role key)
    const supabase = createAdminClient();

    const { data: authData, error: authError } = await supabase.auth.admin.inviteUserByEmail(email, {
      data: {
        first_name: firstName,
        last_name: lastName,
        role,
      },
    });

    if (authError || !authData?.user) {
      console.error('[POST /api/users] Supabase invite error:', authError);
      return Response.json(
        { data: null, error: { message: authError?.message ?? 'Failed to invite user via Supabase' } },
        { status: 500 }
      );
    }

    // Create profile record linked to the Supabase auth user
    const profile = await db.profile.create({
      data: {
        id: authData.user.id,
        email,
        firstName,
        lastName,
        role,
        status: 'INVITED',
        propertyAccess: propertyAccess ?? null,
        mustChangePassword: true,
      },
    });

    return Response.json({ data: profile, error: null }, { status: 201 });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[POST /api/users]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to create user' } },
      { status: 500 }
    );
  }
}
