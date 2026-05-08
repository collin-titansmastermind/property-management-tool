'use client';

import * as React from 'react';
import { TrendingUp, Percent, DollarSign, BarChart3 } from 'lucide-react';
import { KpiCard } from '@/components/shared/kpi-card';
import { WaterfallChart, type WaterfallDataPoint } from '@/components/charts/waterfall-chart';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { UnderwritingAssumptions, ProformaYear } from '@/lib/seed-data';

// ── Types ──────────────────────────────────────────────────────────────────────

interface ReturnsSummaryProps {
  assumptions: UnderwritingAssumptions;
  proforma: ProformaYear[];
}

// ── Return calculations ────────────────────────────────────────────────────────

interface Returns {
  irr: number;
  cocReturn: number;
  equityMultiple: number;
  entryCapRate: number;
  exitValue: number;
  totalEquity: number;
}

function calculateReturns(
  assumptions: UnderwritingAssumptions,
  proforma: ProformaYear[]
): Returns {
  const { purchasePrice, rehabBudget, closingCosts, loanAmount, exitCapRate } = assumptions;
  const totalCost = purchasePrice + rehabBudget + closingCosts;
  const totalEquity = totalCost - loanAmount;

  const lastYear = proforma[proforma.length - 1];
  const exitNoi = lastYear?.noi ?? 0;
  const exitValue = exitCapRate > 0 ? Math.round(exitNoi / (exitCapRate / 100)) : 0;

  const entryCapRate =
    proforma[0]?.noi && purchasePrice > 0
      ? Math.round((proforma[0].noi / purchasePrice) * 1000) / 10
      : 0;

  const totalCashFlow = proforma.reduce((s, y) => s + y.cashFlow, 0);
  const year1Noi = proforma[0]?.noi ?? 0;
  const cocReturn =
    totalEquity > 0
      ? Math.round((proforma[0]?.cashFlow / totalEquity) * 1000) / 10
      : 0;

  // Simplified IRR approximation using equity multiple / hold period
  const proceeds = exitValue - loanAmount;
  const totalReturn = proceeds + totalCashFlow;
  const equityMultiple = totalEquity > 0 ? Math.round((totalReturn / totalEquity) * 100) / 100 : 0;
  const years = proforma.length;
  // XIRR approximation: (EM)^(1/n) - 1
  const irr = years > 0 ? Math.round((Math.pow(equityMultiple, 1 / years) - 1) * 1000) / 10 : 0;

  return { irr, cocReturn, equityMultiple, entryCapRate, exitValue, totalEquity };
}

// ── Waterfall builder ──────────────────────────────────────────────────────────

function buildWaterfallData(
  assumptions: UnderwritingAssumptions,
  returns: Returns
): WaterfallDataPoint[] {
  const { purchasePrice, rehabBudget, closingCosts, loanAmount } = assumptions;
  return [
    { label: 'Purchase', value: -purchasePrice, type: 'negative' },
    { label: 'Rehab', value: -rehabBudget, type: 'negative' },
    { label: 'Closing', value: -closingCosts, type: 'negative' },
    { label: 'Loan', value: loanAmount, type: 'positive' },
    { label: 'Exit Value', value: returns.exitValue, type: 'positive' },
    { label: 'Net Return', value: 0, type: 'total' },
  ];
}

// ── Component ──────────────────────────────────────────────────────────────────

export function ReturnsSummary({ assumptions, proforma }: ReturnsSummaryProps) {
  const returns = React.useMemo(
    () => calculateReturns(assumptions, proforma),
    [assumptions, proforma]
  );

  const waterfallData = React.useMemo(
    () => buildWaterfallData(assumptions, returns),
    [assumptions, returns]
  );

  function fmtCurrency(n: number): string {
    if (Math.abs(n) >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
    if (Math.abs(n) >= 1_000) return `$${(n / 1_000).toFixed(0)}K`;
    return `$${n.toLocaleString()}`;
  }

  return (
    <div className="space-y-6">
      {/* KPI row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <KpiCard
          title="IRR (Est.)"
          value={`${returns.irr.toFixed(1)}%`}
          subtitle="Annualized return"
          icon={TrendingUp}
          variant={returns.irr >= 15 ? 'success' : returns.irr >= 10 ? 'warning' : 'danger'}
        />
        <KpiCard
          title="Cash-on-Cash"
          value={`${returns.cocReturn.toFixed(1)}%`}
          subtitle="Year 1 cash return"
          icon={Percent}
          variant={returns.cocReturn >= 8 ? 'success' : returns.cocReturn >= 5 ? 'warning' : 'danger'}
        />
        <KpiCard
          title="Equity Multiple"
          value={`${returns.equityMultiple.toFixed(2)}x`}
          subtitle="Total equity return"
          icon={BarChart3}
          variant={returns.equityMultiple >= 2 ? 'success' : returns.equityMultiple >= 1.5 ? 'warning' : 'danger'}
        />
        <KpiCard
          title="Entry Cap Rate"
          value={`${returns.entryCapRate.toFixed(1)}%`}
          subtitle="Y1 NOI / Purchase price"
          icon={DollarSign}
          variant={returns.entryCapRate >= 6 ? 'success' : returns.entryCapRate >= 4.5 ? 'default' : 'warning'}
        />
      </div>

      {/* Totals row */}
      <div className="grid grid-cols-2 gap-4">
        <div className="rounded-lg border border-[var(--border)] px-4 py-3">
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--muted-foreground)] mb-1">
            Total Equity Required
          </p>
          <p className="text-xl font-mono font-semibold text-[var(--foreground)] tabular-nums">
            {fmtCurrency(returns.totalEquity)}
          </p>
        </div>
        <div className="rounded-lg border border-[var(--border)] px-4 py-3">
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--muted-foreground)] mb-1">
            Projected Exit Value
          </p>
          <p className="text-xl font-mono font-semibold text-[#22c97a] tabular-nums">
            {fmtCurrency(returns.exitValue)}
          </p>
        </div>
      </div>

      {/* Waterfall chart */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Capital Stack Waterfall</CardTitle>
          <p className="text-xs text-[var(--muted-foreground)]">
            Equity in, debt leverage, and projected exit value
          </p>
        </CardHeader>
        <CardContent className="pt-0">
          <WaterfallChart data={waterfallData} height={300} />
        </CardContent>
      </Card>
    </div>
  );
}
