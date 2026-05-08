"use client";

import * as React from "react";
import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { ChartTooltip, type ChartTooltipProps } from "./chart-tooltip";

export interface IncomeExpenseDataPoint {
  month: string;
  income: number;
  expense: number;
  noi: number;
}

export interface IncomeExpenseChartProps {
  data: IncomeExpenseDataPoint[];
  height?: number;
}

function formatCurrency(value: number): string {
  if (Math.abs(value) >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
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

export function IncomeExpenseChart({ data, height = 300 }: IncomeExpenseChartProps) {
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
          <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#22c97a" stopOpacity={0.9} />
            <stop offset="100%" stopColor="#22c97a" stopOpacity={0.6} />
          </linearGradient>
          <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f5a623" stopOpacity={0.9} />
            <stop offset="100%" stopColor="#f5a623" stopOpacity={0.6} />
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
        <Legend
          wrapperStyle={{
            color: LABEL_COLOR,
            fontSize: 12,
            paddingTop: 12,
            fontFamily: "inherit",
          }}
        />
        <Bar dataKey="income" name="Income" fill="url(#incomeGrad)" radius={[3, 3, 0, 0]} maxBarSize={40} />
        <Bar dataKey="expense" name="Expense" fill="url(#expenseGrad)" radius={[3, 3, 0, 0]} maxBarSize={40} />
        <Line
          type="monotone"
          dataKey="noi"
          name="NOI"
          stroke="#3d7fff"
          strokeWidth={2}
          dot={{ r: 3, fill: "#3d7fff", strokeWidth: 0 }}
          activeDot={{ r: 5, fill: "#3d7fff", strokeWidth: 0 }}
        />
      </ComposedChart>
    </ResponsiveContainer>
  );
}
