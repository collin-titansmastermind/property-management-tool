"use client";

import * as React from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
} from "recharts";
import { ChartTooltip } from "./chart-tooltip";

export interface VarianceBarsDataPoint {
  label: string;
  variance: number;
  variancePct: number;
}

export interface VarianceBarsProps {
  data: VarianceBarsDataPoint[];
  height?: number;
}

const GRID_COLOR = "rgba(255,255,255,0.07)";
const LABEL_COLOR = "#8c939e";
const MONO_FONT = "var(--font-mono, monospace)";
const FAVORABLE_COLOR = "#22c97a";
const UNFAVORABLE_COLOR = "#e8504a";

function formatCurrency(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "+";
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${sign}$${(abs / 1_000).toFixed(0)}K`;
  return `${sign}$${abs.toLocaleString()}`;
}

export function VarianceBars({ data, height = 300 }: VarianceBarsProps) {
  if (!data || data.length === 0) {
    return (
      <div
        style={{
          height,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: LABEL_COLOR,
          fontSize: 13,
        }}
      >
        No data available
      </div>
    );
  }

  // Dynamic label width based on longest label
  const maxLabelLen = Math.max(...data.map((d) => d.label.length));
  const labelWidth = Math.min(Math.max(maxLabelLen * 6.5, 80), 160);

  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart
        data={data}
        layout="vertical"
        margin={{ top: 4, right: 48, bottom: 0, left: 8 }}
      >
        <CartesianGrid strokeDasharray="3 3" stroke={GRID_COLOR} horizontal={false} />
        <XAxis
          type="number"
          tickFormatter={(v: number) => formatCurrency(v)}
          tick={{ fill: LABEL_COLOR, fontSize: 10, fontFamily: MONO_FONT }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          type="category"
          dataKey="label"
          width={labelWidth}
          tick={{ fill: LABEL_COLOR, fontSize: 11, fontFamily: "inherit" }}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip
          cursor={{ fill: "rgba(255,255,255,0.04)" }}
          content={({ active, payload, label }) => {
            if (!active || !payload || !payload[0]) return null;
            const entry = payload[0].payload as VarianceBarsDataPoint;
            return (
              <ChartTooltip
                active={active}
                payload={[
                  {
                    name: "Variance",
                    value: entry.variance,
                    color: entry.variance >= 0 ? FAVORABLE_COLOR : UNFAVORABLE_COLOR,
                  },
                  {
                    name: "Variance %",
                    value: entry.variancePct,
                    color: entry.variancePct >= 0 ? FAVORABLE_COLOR : UNFAVORABLE_COLOR,
                  },
                ]}
                label={label as string}
                formatter={(value, name) =>
                  name === "Variance %" ? `${value.toFixed(1)}%` : formatCurrency(value)
                }
              />
            );
          }}
        />
        <ReferenceLine x={0} stroke="rgba(255,255,255,0.2)" strokeWidth={1} />
        <Bar dataKey="variance" maxBarSize={18} radius={[2, 2, 2, 2]}>
          {data.map((entry, index) => (
            <Cell
              key={`cell-${index}`}
              fill={entry.variance >= 0 ? FAVORABLE_COLOR : UNFAVORABLE_COLOR}
              fillOpacity={0.85}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
