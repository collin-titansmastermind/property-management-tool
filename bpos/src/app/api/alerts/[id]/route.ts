import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { requirePermission } from '@/lib/auth/guards';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const anyDb = db as any;

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  try {
    await requirePermission('dashboard', 'read');

    const { id } = await params;
    const alertId = parseInt(id, 10);

    if (isNaN(alertId)) {
      return Response.json(
        { data: null, error: { message: 'Invalid alert id' } },
        { status: 400 }
      );
    }

    const body = await request.json();
    const { isDismissed, isResolved } = body;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const data: Record<string, any> = {};
    const now = new Date();

    if (isDismissed !== undefined) {
      data.isDismissed = isDismissed;
      data.dismissedAt = isDismissed ? now : null;
    }

    if (isResolved !== undefined) {
      data.isResolved = isResolved;
      data.resolvedAt = isResolved ? now : null;
    }

    if (Object.keys(data).length === 0) {
      return Response.json(
        { data: null, error: { message: 'No fields to update' } },
        { status: 400 }
      );
    }

    const alert = await anyDb.alert.update({
      where: { id: alertId },
      data,
      include: { property: { select: { id: true, name: true } } },
    });

    return Response.json({ data: alert, error: null });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[PATCH /api/alerts/[id]]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to update alert' } },
      { status: 500 }
    );
  }
}
