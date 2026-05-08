"use client";

import * as React from "react";
import {
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { ChartTooltip, type ChartTooltipProps } from "./chart-tooltip";

export interface NoiTrendDataPoint {
  month: string;
  noi: number;
  budget?: number;
}

export interface NoiTrendChartProps {
  data: NoiTrendDataPoint[];
  height?: number;
}

function formatCurrency(value: number): string {
  if (Math.abs(value) >= 1_000_000) return `$${(value / 1_000_000).toFixed(2)}M`;
  if (Math.abs(value) >= 1_000) return `$${(value / 1_000).toFixed(0)}K`;
  return `$${value.toLocaleString()}`;
}

function currencyTick(value: number): string {
  if (Math.abs(value) >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
  if (Math.abs(value) >= 1_000) return `$${(value / 1_000).toFixed(0)}K`;
  return `$${value}`;
}

const GRID_COLOR = "rgba(255,255,255,0.07)";
const LABEL_COLOR = "#8c939e";
const MONO_FONT = "var(--font-mono, monospace)";

export function NoiTrendChart({ data, height = 300 }: NoiTrendChartProps) {
  const hasBudget = data?.some((d) => d.budget !== undefined && d.budget !== null);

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

  return (
    <ResponsiveContainer width="100%" height={height}>
      <ComposedChart data={data} margin={{ top: 8, right: 16, bottom: 0, left: 8 }}>
        <defs>
          <linearGradient id="noiAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3d7fff" stopOpacity={0.25} />
            <stop offset="100%" stopColor="#3d7fff" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid
          strokeDasharray="3 3"
          stroke={GRID_COLOR}
          vertical={false}
        />
        <XAxis
          dataKey="month"
          tick={{ fill: LABEL_COLOR, fontSize: 11, fontFamily: MONO_FONT }}
          axisLine={false}
          tickLine={false}
          dy={8}
        />
        <YAxis
          tickFormatter={currencyTick}
          tick={{ fill: LABEL_COLOR, fontSize: 11, fontFamily: MONO_FONT }}
          axisLine={false}
          tickLine={false}
          width={56}
        />
        <Tooltip
          content={({ active, payload, label }) => (
            <ChartTooltip
              active={active}
              payload={payload as unknown as ChartTooltipProps["payload"]}
              label={label as string}
              formatter={formatCurrency}
            />
          )}
        />
        {hasBudget && (
          <Legend
            wrapperStyle={{
              color: LABEL_COLOR,
              fontSize: 12,
              paddingTop: 12,
              fontFamily: "inherit",
            }}
          />
        )}
        <Area
          type="monotone"
          dataKey="noi"
          name="Actual NOI"
          stroke="#3d7fff"
          strokeWidth={2}
          fill="url(#noiAreaGrad)"
          dot={{ r: 3, fill: "#3d7fff", strokeWidth: 0 }}
          activeDot={{ r: 5, fill: "#3d7fff", strokeWidth: 0 }}
        />
        {hasBudget && (
          <Line
            type="monotone"
            dataKey="budget"
            name="Budget"
            stroke="#9b7aff"
            strokeWidth={1.5}
            strokeDasharray="5 4"
            dot={false}
            activeDot={{ r: 4, fill: "#9b7aff", strokeWidth: 0 }}
          />
        )}
      </ComposedChart>
    </ResponsiveContainer>
  );
}
