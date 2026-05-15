'use client';

import * as React from 'react';
import { Home, Clock, AlertCircle } from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { InsightCard } from './insight-card';
import { ChartTooltip, type ChartTooltipProps } from '@/components/charts/chart-tooltip';
import {
  generateProperties,
  generateOccupancySnapshots,
  aggregateOccupancy,
} from '@/lib/seed-data';

// ── Helpers ────────────────────────────────────────────────────────────────────

function fmtPct(n: number): string {
  return `${n.toFixed(1)}%`;
}

const GRID_COLOR = 'var(--border)';
const LABEL_COLOR = 'var(--muted-foreground)';
const MONO_FONT = 'var(--font-mono, monospace)';

// ── Progress ring (SVG) ────────────────────────────────────────────────────────

interface ProgressRingProps {
  value: number; // 0–100
  size?: number;
  strokeWidth?: number;
}

function ProgressRing({ value, size = 120, strokeWidth = 10 }: ProgressRingProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (value / 100) * circumference;
  const isGood = value >= 90;
  const isFair = value >= 80;

  const color = isGood ? '#22c97a' : isFair ? 'var(--chart-3)' : 'var(--chart-4)';

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      aria-label={`Occupancy: ${value.toFixed(1)}%`}
    >
      {/* Track */}
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="var(--border)"
        strokeWidth={strokeWidth}
      />
      {/* Progress */}
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        style={{ transition: 'stroke-dashoffset 0.6s ease' }}
      />
      {/* Center label */}
      <text
        x={size / 2}
        y={size / 2}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={size * 0.18}
        fontWeight="700"
        fill="var(--foreground)"
        fontFamily="var(--font-mono, monospace)"
      >
        {value.toFixed(1)}%
      </text>
    </svg>
  );
}

// ── Lease expiration data ──────────────────────────────────────────────────────

function buildLeaseExpirationData(properties: ReturnType<typeof generateProperties>) {
  // Generate next 12 months of lease expirations by summing across properties
  const monthMap = new Map<string, number>();
  const now = new Date(2025, 3, 1); // Apr 2025 baseline

  for (const prop of properties) {
    const snaps = generateOccupancySnapshots(prop.id, 12);
    snaps.forEach((snap, i) => {
      const d = new Date(now);
      d.setMonth(d.getMonth() + i);
      const label = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
      const existing = monthMap.get(label) ?? 0;
      // Use the 90-day expiring as proxy for "expiring this month"
      monthMap.set(label, existing + snap.leasesExpiring90);
    });
  }

  return Array.from(monthMap.entries()).map(([label, count]) => ({
    label,
    count,
  }));
}

// ── Component ──────────────────────────────────────────────────────────────────

export function OccupancyTab() {
  const properties = React.useMemo(() => generateProperties(), []);

  const occupancy = React.useMemo(() => aggregateOccupancy(properties), [properties]);

  const propertyOccupancy = React.useMemo(() => {
    return properties.map((prop) => {
      const snaps = generateOccupancySnapshots(prop.id, 1);
      const s = snaps[0];
      return {
        id: prop.id,
        name: prop.name,
        city: prop.city,
        state: prop.state,
        occupancyRate: s.occupancyRate,
        occupiedUnits: s.occupiedUnits,
        totalUnits: s.totalUnits,
        vacantUnits: s.totalUnits - s.occupiedUnits,
        expiring30: s.leasesExpiring30,
        expiring60: s.leasesExpiring60,
        expiring90: s.leasesExpiring90,
        avgRent: s.avgRent,
      };
    });
  }, [properties]);

  const expirationData = React.useMemo(
    () => buildLeaseExpirationData(properties),
    [properties]
  );

  // Total expirations in next 30/60/90 days (sum across latest snapshot)
  const totalExpiring30 = React.useMemo(
    () => propertyOccupancy.reduce((s, p) => s + p.expiring30, 0),
    [propertyOccupancy]
  );
  const totalExpiring60 = React.useMemo(
    () => propertyOccupancy.reduce((s, p) => s + p.expiring60, 0),
    [propertyOccupancy]
  );

  // Best and worst occupancy properties
  const worstProp = [...propertyOccupancy].sort(
    (a, b) => a.occupancyRate - b.occupancyRate
  )[0];

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      {/* ── Occupancy Summary ─────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {/* Ring + main stat */}
        <Card className="md:col-span-1">
          <CardContent className="flex flex-col items-center justify-center gap-3 py-8">
            <ProgressRing value={occupancy.rate} size={128} strokeWidth={12} />
            <div className="text-center">
              <p className="text-sm font-medium text-[var(--foreground)]">
                Portfolio Occupancy
              </p>
              <p className="text-xs text-[var(--muted-foreground)] mt-0.5">
                {occupancy.occupied} of {occupancy.total} units occupied
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Stat cards */}
        <div className="flex flex-col gap-4 md:col-span-2">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {/* Vacant units */}
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <div className="rounded-md bg-[#f5a623]/15 p-1.5">
                    <Home className="h-3.5 w-3.5 text-[#f5a623]" />
                  </div>
                  <span className="text-xs font-medium text-[var(--muted-foreground)] uppercase tracking-wider">
                    Vacant Units
                  </span>
                </div>
                <p className="font-mono text-2xl font-semibold text-[var(--foreground)] tabular-nums">
                  {occupancy.vacant}
                </p>
                <p className="text-xs text-[var(--muted-foreground)] mt-1">
                  {fmtPct((occupancy.vacant / occupancy.total) * 100)} vacancy rate
                </p>
              </CardContent>
            </Card>

            {/* Expiring 30 days */}
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <div className="rounded-md bg-[var(--primary)]/15 p-1.5">
                    <Clock className="h-3.5 w-3.5 text-[var(--primary)]" />
                  </div>
                  <span className="text-xs font-medium text-[var(--muted-foreground)] uppercase tracking-wider">
                    Expiring 30d
                  </span>
                </div>
                <p className="font-mono text-2xl font-semibold text-[var(--foreground)] tabular-nums">
                  {totalExpiring30}
                </p>
                <p className="text-xs text-[var(--muted-foreground)] mt-1">
                  leases expiring soon
                </p>
              </CardContent>
            </Card>

            {/* Expiring 60 days */}
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <div className="rounded-md bg-[#e8504a]/15 p-1.5">
                    <AlertCircle className="h-3.5 w-3.5 text-[#e8504a]" />
                  </div>
                  <span className="text-xs font-medium text-[var(--muted-foreground)] uppercase tracking-wider">
                    Expiring 60d
                  </span>
                </div>
                <p className="font-mono text-2xl font-semibold text-[var(--foreground)] tabular-nums">
                  {totalExpiring60}
                </p>
                <p className="text-xs text-[var(--muted-foreground)] mt-1">
                  need renewal outreach
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Occupancy by property table */}
          <Card className="flex-1">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold text-[var(--foreground)]">
                Occupancy by Property
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)]">
                    <th className="pb-2 text-left text-xs font-medium text-[var(--muted-foreground)] uppercase tracking-wider">
                      Property
                    </th>
                    <th className="pb-2 text-right text-xs font-medium text-[var(--muted-foreground)] uppercase tracking-wider">
                      Occupancy
                    </th>
                    <th className="pb-2 text-right text-xs font-medium text-[var(--muted-foreground)] uppercase tracking-wider">
                      Vacant
                    </th>
                    <th className="pb-2 text-right text-xs font-medium text-[var(--muted-foreground)] uppercase tracking-wider hidden sm:table-cell">
                      30d Exp.
                    </th>
                    <th className="pb-2 text-right text-xs font-medium text-[var(--muted-foreground)] uppercase tracking-wider hidden sm:table-cell">
                      60d Exp.
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {propertyOccupancy.map((prop) => {
                    const isGood = prop.occupancyRate >= 90;
                    const isFair = prop.occupancyRate >= 80;
                    const barColor = isGood
                      ? '#22c97a'
                      : isFair
                      ? 'var(--chart-3)'
                      : 'var(--chart-4)';

                    return (
                      <tr key={prop.id} className="group">
                        <td className="py-2.5 pr-4">
                          <p className="font-medium text-[var(--foreground)] truncate max-w-[160px]">
                            {prop.name}
                          </p>
                          <p className="text-xs text-[var(--muted-foreground)]">
                            {prop.city}, {prop.state}
                          </p>
                        </td>
                        <td className="py-2.5 text-right">
                          <div className="flex flex-col items-end gap-1">
                            <span
                              className="font-mono text-sm tabular-nums font-medium"
                              style={{ color: barColor }}
                            >
                              {fmtPct(prop.occupancyRate)}
                            </span>
                            <Progress
                              value={prop.occupancyRate}
                              className="w-16 h-1"
                            />
                          </div>
                        </td>
                        <td className="py-2.5 text-right">
                          <span className="font-mono text-sm tabular-nums text-[#f5a623]">
                            {prop.vacantUnits}
                          </span>
                        </td>
                        <td className="py-2.5 text-right hidden sm:table-cell">
                          <span className="font-mono text-sm tabular-nums text-[var(--muted-foreground)]">
                            {prop.expiring30}
                          </span>
                        </td>
                        <td className="py-2.5 text-right hidden sm:table-cell">
                          <span className="font-mono text-sm tabular-nums text-[var(--muted-foreground)]">
                            {prop.expiring60}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* ── Lease Expiration Calendar ─────────────────────────────────────────── */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold text-[var(--foreground)]">
            Lease Expirations — Next 12 Months
          </CardTitle>
          <p className="text-xs text-[var(--muted-foreground)]">
            Number of leases expiring per month across all properties
          </p>
        </CardHeader>
        <CardContent className="pt-0">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart
              data={expirationData}
              margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke={GRID_COLOR}
                vertical={false}
              />
              <XAxis
                dataKey="label"
                tick={{ fill: LABEL_COLOR, fontSize: 11, fontFamily: MONO_FONT }}
                axisLine={false}
                tickLine={false}
                dy={8}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: LABEL_COLOR, fontSize: 11, fontFamily: MONO_FONT }}
                axisLine={false}
                tickLine={false}
                width={28}
              />
              <Tooltip
                content={({ active, payload, label }) => (
                  <ChartTooltip
                    active={active}
                    payload={payload as unknown as ChartTooltipProps['payload']}
                    label={label as string}
                    formatter={(v) => `${v} leases`}
                  />
                )}
              />
              <Bar
                dataKey="count"
                name="Expiring Leases"
                fill="var(--chart-1)"
                radius={[3, 3, 0, 0]}
                maxBarSize={32}
              />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* ── Insight Card ───────────────────────────────────────────────────────── */}
      <InsightCard
        direction={occupancy.rate >= 88 ? 'positive' : 'negative'}
        whatChanged={`Portfolio occupancy is ${fmtPct(occupancy.rate)} with ${occupancy.vacant} vacant units across ${properties.length} properties.`}
        whyItMatters={
          occupancy.rate >= 88
            ? 'Occupancy above 88% supports strong revenue generation and indicates healthy demand for your portfolio.'
            : 'Below 88% occupancy compresses NOI and may indicate leasing velocity issues or market softness.'
        }
        suggestedAction={
          worstProp
            ? {
                label: `Focus leasing effort at ${worstProp.name} (${fmtPct(worstProp.occupancyRate)})`,
              }
            : undefined
        }
      />
    </motion.div>
  );
}
