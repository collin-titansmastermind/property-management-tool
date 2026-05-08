import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { requireAuth } from '@/lib/auth/guards';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const anyDb = db as any;

type RouteContext = { params: Promise<{ resource: string }> };

// ── CSV helpers ─────────────────────────────────────────────────────────────

function escapeCsvValue(value: unknown): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  // Wrap in quotes if it contains commas, quotes, or newlines
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function rowsToCsv(rows: Record<string, unknown>[]): string {
  if (rows.length === 0) return '';
  const headers = Object.keys(rows[0]);
  const headerRow = headers.map(escapeCsvValue).join(',');
  const dataRows = rows.map((row) =>
    headers.map((h) => escapeCsvValue(row[h])).join(',')
  );
  return [headerRow, ...dataRows].join('\n');
}

// ── Resource fetchers ────────────────────────────────────────────────────────

async function fetchProperties(searchParams: URLSearchParams) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const where: Record<string, any> = { isActive: true };
  const groupId = searchParams.get('groupId');
  if (groupId) where.propertyGroupId = parseInt(groupId, 10);

  const rows = await anyDb.property.findMany({
    where,
    include: { propertyGroup: { select: { name: true } } },
    orderBy: { name: 'asc' },
  });

  return rows.map((p: Record<string, unknown> & { propertyGroup?: { name?: string } }) => ({
    id: p.id,
    name: p.name,
    address: p.address,
    city: p.city,
    state: p.state,
    zip: p.zip,
    type: p.type,
    unitCount: p.unitCount,
    yearBuilt: p.yearBuilt,
    sqft: p.sqft,
    group: p.propertyGroup?.name ?? '',
    createdAt: p.createdAt,
  }));
}

async function fetchDeals(searchParams: URLSearchParams) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const where: Record<string, any> = {};
  const phase = searchParams.get('phase');
  const propertyId = searchParams.get('propertyId');
  if (phase) where.phase = phase;
  if (propertyId) where.propertyId = parseInt(propertyId, 10);

  const rows = await anyDb.deal.findMany({
    where,
    include: { property: { select: { name: true } } },
    orderBy: { createdAt: 'desc' },
  });

  return rows.map((d: Record<string, unknown> & { property?: { name?: string } }) => ({
    id: d.id,
    name: d.name,
    property: d.property?.name ?? '',
    phase: d.phase,
    address: d.address,
    city: d.city,
    state: d.state,
    unitCount: d.unitCount,
    askingPrice: d.askingPrice,
    notes: d.notes,
    createdAt: d.createdAt,
  }));
}

async function fetchBudgets(searchParams: URLSearchParams) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const where: Record<string, any> = {};
  const propertyId = searchParams.get('propertyId');
  const year = searchParams.get('year');
  if (propertyId) where.propertyId = parseInt(propertyId, 10);
  if (year) where.year = parseInt(year, 10);

  const rows = await anyDb.budget.findMany({
    where,
    include: { property: { select: { name: true } } },
    orderBy: [{ propertyId: 'asc' }, { year: 'desc' }],
  });

  return rows.map((b: Record<string, unknown> & { property?: { name?: string } }) => ({
    id: b.id,
    property: b.property?.name ?? '',
    year: b.year,
    totalIncome: b.totalIncome,
    totalExpense: b.totalExpense,
    noi: b.noi,
    createdAt: b.createdAt,
  }));
}

async function fetchActuals(searchParams: URLSearchParams) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const where: Record<string, any> = {};
  const propertyId = searchParams.get('propertyId');
  const year = searchParams.get('year');
  const month = searchParams.get('month');
  if (propertyId) where.propertyId = parseInt(propertyId, 10);
  if (year) where.year = parseInt(year, 10);
  if (month) where.month = parseInt(month, 10);

  const rows = await anyDb.actual.findMany({
    where,
    include: { property: { select: { name: true } } },
    orderBy: [{ year: 'desc' }, { month: 'desc' }],
  });

  // Flatten values JSON into separate columns — collect all account codes first
  const allCodes = new Set<string>();
  for (const row of rows) {
    if (row.values && typeof row.values === 'object') {
      Object.keys(row.values as Record<string, unknown>).forEach((k) => allCodes.add(k));
    }
  }
  const sortedCodes = Array.from(allCodes).sort();

  return rows.map((a: Record<string, unknown> & { property?: { name?: string }; values?: Record<string, unknown> }) => {
    const flat: Record<string, unknown> = {
      id: a.id,
      property: a.property?.name ?? '',
      year: a.year,
      month: a.month,
    };
    for (const code of sortedCodes) {
      flat[code] = (a.values as Record<string, unknown>)?.[code] ?? '';
    }
    flat.createdAt = a.createdAt;
    return flat;
  });
}

async function fetchAlerts(searchParams: URLSearchParams) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const where: Record<string, any> = {};
  const propertyId = searchParams.get('propertyId');
  const severity = searchParams.get('severity');
  const category = searchParams.get('category');
  if (propertyId) where.propertyId = parseInt(propertyId, 10);
  if (severity) where.severity = severity;
  if (category) where.category = category;

  const rows = await anyDb.alert.findMany({
    where,
    include: { property: { select: { name: true } } },
    orderBy: { createdAt: 'desc' },
  });

  return rows.map((a: Record<string, unknown> & { property?: { name?: string } }) => ({
    id: a.id,
    property: a.property?.name ?? '',
    category: a.category,
    severity: a.severity,
    title: a.title,
    message: a.message,
    metric: a.metric,
    actual: a.actual,
    threshold: a.threshold,
    isDismissed: a.isDismissed,
    isResolved: a.isResolved,
    createdAt: a.createdAt,
  }));
}

async function fetchUnits(searchParams: URLSearchParams) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const where: Record<string, any> = {};
  const propertyId = searchParams.get('propertyId');
  const isOccupied = searchParams.get('isOccupied');
  if (propertyId) where.propertyId = parseInt(propertyId, 10);
  if (isOccupied !== null) where.isOccupied = isOccupied !== 'false';

  const rows = await anyDb.rentalUnit.findMany({
    where,
    include: {
      property: { select: { name: true } },
      leases: {
        where: { isActive: true },
        orderBy: { leaseEnd: 'desc' },
        take: 1,
      },
    },
    orderBy: [{ propertyId: 'asc' }, { unitNumber: 'asc' }],
  });

  return rows.map((u: Record<string, unknown> & {
    property?: { name?: string };
    leases?: Array<{ tenantName?: string; leaseStart?: Date; leaseEnd?: Date; monthlyRent?: number }>;
  }) => {
    const activeLease = u.leases?.[0];
    return {
      id: u.id,
      property: u.property?.name ?? '',
      unitNumber: u.unitNumber,
      unitType: u.unitType,
      sqft: u.sqft,
      marketRent: u.marketRent,
      isOccupied: u.isOccupied,
      tenantName: activeLease?.tenantName ?? '',
      leaseStart: activeLease?.leaseStart ?? '',
      leaseEnd: activeLease?.leaseEnd ?? '',
      monthlyRent: activeLease?.monthlyRent ?? '',
    };
  });
}

async function fetchOccupancy(searchParams: URLSearchParams) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const where: Record<string, any> = {};
  const propertyId = searchParams.get('propertyId');
  const startMonth = searchParams.get('startMonth');
  const endMonth = searchParams.get('endMonth');
  if (propertyId) where.propertyId = parseInt(propertyId, 10);
  if (startMonth || endMonth) {
    where.month = {};
    if (startMonth) where.month.gte = new Date(startMonth);
    if (endMonth) where.month.lte = new Date(endMonth);
  }

  const rows = await anyDb.occupancySnapshot.findMany({
    where,
    include: { property: { select: { name: true } } },
    orderBy: [{ propertyId: 'asc' }, { month: 'asc' }],
  });

  return rows.map((o: Record<string, unknown> & { property?: { name?: string } }) => ({
    id: o.id,
    property: o.property?.name ?? '',
    month: o.month,
    totalUnits: o.totalUnits,
    occupiedUnits: o.occupiedUnits,
    occupancyRate: o.occupancyRate,
    avgRent: o.avgRent,
  }));
}

// ── Route handler ─────────────────────────────────────────────────────────────

const SUPPORTED_RESOURCES = [
  'properties', 'deals', 'budgets', 'actuals', 'alerts', 'units', 'occupancy',
] as const;

type SupportedResource = (typeof SUPPORTED_RESOURCES)[number];

export async function GET(request: NextRequest, { params }: RouteContext) {
  try {
    await requireAuth();

    const { resource } = await params;
    const { searchParams } = request.nextUrl;
    const format = searchParams.get('format') ?? 'json';

    if (!SUPPORTED_RESOURCES.includes(resource as SupportedResource)) {
      return Response.json(
        {
          data: null,
          error: {
            message: `Unsupported resource "${resource}". Supported: ${SUPPORTED_RESOURCES.join(', ')}`,
          },
        },
        { status: 400 }
      );
    }

    let rows: Record<string, unknown>[] = [];

    switch (resource as SupportedResource) {
      case 'properties':
        rows = await fetchProperties(searchParams);
        break;
      case 'deals':
        rows = await fetchDeals(searchParams);
        break;
      case 'budgets':
        rows = await fetchBudgets(searchParams);
        break;
      case 'actuals':
        rows = await fetchActuals(searchParams);
        break;
      case 'alerts':
        rows = await fetchAlerts(searchParams);
        break;
      case 'units':
        rows = await fetchUnits(searchParams);
        break;
      case 'occupancy':
        rows = await fetchOccupancy(searchParams);
        break;
    }

    if (format === 'csv') {
      const csv = rowsToCsv(rows);
      return new Response(csv, {
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': `attachment; filename="${resource}-export.csv"`,
        },
      });
    }

    return Response.json({ data: rows, error: null });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error(`[GET /api/export/[resource]]`, err);
    return Response.json(
      { data: null, error: { message: 'Export failed' } },
      { status: 500 }
    );
  }
}
