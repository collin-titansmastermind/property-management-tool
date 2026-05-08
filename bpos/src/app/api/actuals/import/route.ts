import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { requirePermission } from '@/lib/auth/guards';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const anyDb = db as any;

/**
 * Expected CSV format (header row required):
 * propertyId,year,month,accountCode,amount
 *
 * Each row is upserted into the Actual table, merging values by account code.
 */
export async function POST(request: NextRequest) {
  try {
    await requirePermission('tracking', 'edit');

    const formData = await request.formData();
    const file = formData.get('file');

    if (!file || typeof file === 'string') {
      return Response.json(
        { data: null, error: { message: 'No file provided. Send a multipart form with a "file" field.' } },
        { status: 400 }
      );
    }

    const text = await (file as File).text();
    const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);

    if (lines.length < 2) {
      return Response.json(
        { data: null, error: { message: 'CSV must have a header row and at least one data row' } },
        { status: 400 }
      );
    }

    const [header, ...rows] = lines;
    const headers = header.split(',').map((h) => h.trim().toLowerCase());

    const required = ['propertyid', 'year', 'month', 'accountcode', 'amount'];
    const missing = required.filter((r) => !headers.includes(r));
    if (missing.length > 0) {
      return Response.json(
        { data: null, error: { message: `CSV missing required columns: ${missing.join(', ')}` } },
        { status: 400 }
      );
    }

    const idx = {
      propertyId: headers.indexOf('propertyid'),
      year: headers.indexOf('year'),
      month: headers.indexOf('month'),
      accountCode: headers.indexOf('accountcode'),
      amount: headers.indexOf('amount'),
    };

    // Group rows by (propertyId, year, month) to build values objects
    const grouped = new Map<
      string,
      { propertyId: number; year: number; month: number; values: Record<string, number> }
    >();

    for (const row of rows) {
      const cols = row.split(',').map((c) => c.trim());
      const propertyId = parseInt(cols[idx.propertyId], 10);
      const year = parseInt(cols[idx.year], 10);
      const month = parseInt(cols[idx.month], 10);
      const accountCode = cols[idx.accountCode];
      const amount = parseFloat(cols[idx.amount]);

      if (isNaN(propertyId) || isNaN(year) || isNaN(month) || !accountCode || isNaN(amount)) {
        continue; // Skip malformed rows
      }

      if (month < 1 || month > 12) continue;

      const key = `${propertyId}:${year}:${month}`;
      if (!grouped.has(key)) {
        grouped.set(key, { propertyId, year, month, values: {} });
      }
      grouped.get(key)!.values[accountCode] = amount;
    }

    if (grouped.size === 0) {
      return Response.json(
        { data: null, error: { message: 'No valid rows found in CSV' } },
        { status: 400 }
      );
    }

    let importedCount = 0;

    for (const { propertyId, year, month, values } of grouped.values()) {
      // Fetch existing record to merge values rather than overwrite
      const existing = await anyDb.actual.findUnique({
        where: { propertyId_year_month: { propertyId, year, month } },
      });

      const mergedValues = existing
        ? { ...(existing.values as Record<string, number>), ...values }
        : values;

      await anyDb.actual.upsert({
        where: { propertyId_year_month: { propertyId, year, month } },
        create: { propertyId, year, month, values: mergedValues },
        update: { values: mergedValues },
      });

      importedCount++;
    }

    return Response.json({
      data: { imported: importedCount },
      error: null,
    });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[POST /api/actuals/import]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to import actuals' } },
      { status: 500 }
    );
  }
}
