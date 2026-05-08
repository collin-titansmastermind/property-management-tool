import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { requireAuth, requirePermission } from '@/lib/auth/guards';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const anyDb = db as any;

export async function GET() {
  try {
    await requireAuth();

    const groups = await anyDb.propertyGroup.findMany({
      include: {
        _count: {
          select: { properties: true },
        },
      },
      orderBy: { name: 'asc' },
    });

    return Response.json({ data: groups, error: null });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[GET /api/property-groups]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to fetch property groups' } },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    await requirePermission('tracking', 'edit');

    const body = await request.json();
    const { name, description } = body;

    if (!name) {
      return Response.json(
        { data: null, error: { message: 'Missing required field: name' } },
        { status: 400 }
      );
    }

    const group = await anyDb.propertyGroup.create({
      data: { name, description: description ?? null },
    });

    return Response.json({ data: group, error: null }, { status: 201 });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[POST /api/property-groups]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to create property group' } },
      { status: 500 }
    );
  }
}
