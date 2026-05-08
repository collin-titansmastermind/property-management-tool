import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { requirePermission } from '@/lib/auth/guards';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const anyDb = db as any;

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  try {
    await requirePermission('tracking', 'edit');

    const { id } = await params;
    const budgetId = parseInt(id, 10);

    if (isNaN(budgetId)) {
      return Response.json(
        { data: null, error: { message: 'Invalid budget id' } },
        { status: 400 }
      );
    }

    const body = await request.json();
    const { lines, totalIncome, totalExpense, noi } = body;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const data: Record<string, any> = {};
    if (lines !== undefined) data.lines = lines;
    if (totalIncome !== undefined) data.totalIncome = totalIncome != null ? parseFloat(totalIncome) : null;
    if (totalExpense !== undefined) data.totalExpense = totalExpense != null ? parseFloat(totalExpense) : null;
    if (noi !== undefined) data.noi = noi != null ? parseFloat(noi) : null;

    const budget = await anyDb.budget.update({
      where: { id: budgetId },
      data,
      include: { property: { select: { id: true, name: true } } },
    });

    return Response.json({ data: budget, error: null });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[PATCH /api/budgets/[id]]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to update budget' } },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: NextRequest, { params }: RouteContext) {
  try {
    await requirePermission('tracking', 'edit');

    const { id } = await params;
    const budgetId = parseInt(id, 10);

    if (isNaN(budgetId)) {
      return Response.json(
        { data: null, error: { message: 'Invalid budget id' } },
        { status: 400 }
      );
    }

    await anyDb.budget.delete({ where: { id: budgetId } });

    return Response.json({ data: { id: budgetId }, error: null });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[DELETE /api/budgets/[id]]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to delete budget' } },
      { status: 500 }
    );
  }
}
