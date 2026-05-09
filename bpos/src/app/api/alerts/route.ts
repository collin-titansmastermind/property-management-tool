import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { requireAuth, requirePermission } from '@/lib/auth/guards';
import { parsePagination, buildPaginationMeta } from '@/lib/pagination';


export async function GET(request: NextRequest) {
  try {
    await requirePermission('dashboard', 'read');

    const { searchParams } = request.nextUrl;
    const { page, limit, skip, take } = parsePagination(searchParams);
    const propertyId = searchParams.get('propertyId');
    const severity = searchParams.get('severity');
    const category = searchParams.get('category');
    // Default: show only non-dismissed
    const isDismissedParam = searchParams.get('isDismissed');
    const isDismissed = isDismissedParam === null ? false : isDismissedParam !== 'false';

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const where: Record<string, any> = { isDismissed };

    if (propertyId) where.propertyId = parseInt(propertyId, 10);
    if (severity) where.severity = severity;
    if (category) where.category = category;

    const [items, total] = await Promise.all([
      db.alert.findMany({
        where,
        include: { property: { select: { id: true, name: true } } },
        orderBy: [{ severity: 'asc' }, { createdAt: 'desc' }],
        skip,
        take,
      }),
      db.alert.count({ where }),
    ]);

    return Response.json({ data: items, pagination: buildPaginationMeta(total, page, limit), error: null });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[GET /api/alerts]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to fetch alerts' } },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { profile } = await requireAuth();

    const body = await request.json();
    const { propertyId, category, severity, title, message, metric, actual, threshold } = body;

    if (!propertyId || !category || !severity || !title || !message) {
      return Response.json(
        { data: null, error: { message: 'Missing required fields: propertyId, category, severity, title, message' } },
        { status: 400 }
      );
    }

    const alert = await db.alert.create({
      data: {
        propertyId: parseInt(propertyId, 10),
        profileId: profile.id,
        category,
        severity,
        title,
        message,
        metric: metric ?? null,
        actual: actual != null ? parseFloat(actual) : null,
        threshold: threshold != null ? parseFloat(threshold) : null,
      },
      include: { property: { select: { id: true, name: true } } },
    });

    return Response.json({ data: alert, error: null }, { status: 201 });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[POST /api/alerts]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to create alert' } },
      { status: 500 }
    );
  }
}
