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
  ResponsiveContainer,
  LabelList,
} from "recharts";
import { ChartTooltip } from "./chart-tooltip";

export interface WaterfallDataPoint {
  label: string;
  value: number;
  type: "positive" | "negative" | "total";
}

export interface WaterfallChartProps {
  data: WaterfallDataPoint[];
  height?: number;
}

interface WaterfallBarData {
  label: string;
  value: number;
  type: "positive" | "negative" | "total";
  /** transparent offset bar stacked below */
  offset: number;
  /** actual visible bar height (always positive) */
  barValue: number;
  displayValue: number;
}

const GRID_COLOR = "rgba(255,255,255,0.07)";
const LABEL_COLOR = "#8c939e";
const MONO_FONT = "var(--font-mono, monospace)";

const TYPE_COLORS: Record<WaterfallDataPoint["type"], string> = {
  positive: "#22c97a",
  negative: "#e8504a",
  total: "#3d7fff",
};

function formatCurrency(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1_000_000) return `$${(value / 1_000_000).toFixed(2)}M`;
  if (abs >= 1_000) return `$${(value / 1_000).toFixed(0)}K`;
  return `$${value.toLocaleString()}`;
}

function currencyTick(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `$${(value / 1_000).toFixed(0)}K`;
  return `$${value}`;
}

function buildWaterfallData(raw: WaterfallDataPoint[]): WaterfallBarData[] {
  let runningTotal = 0;
  return raw.map((point) => {
    if (point.type === "total") {
      const result: WaterfallBarData = {
        ...point,
        offset: 0,
        barValue: Math.abs(runningTotal + point.value),
        displayValue: runningTotal + point.value,
      };
      runningTotal += point.value;
      return result;
    }

    const barValue = Math.abs(point.value);
    const startY = point.value < 0 ? runningTotal + point.value : runningTotal;
    const result: WaterfallBarData = {
      ...point,
      offset: startY,
      barValue,
      displayValue: point.value,
    };
    runningTotal += point.value;
    return result;
  });
}

// Custom label to show currency values above bars
function ValueLabel({
  x,
  y,
  width,
  type,
  displayValue,
}: {
  x: number;
  y: number;
  width: number;
  type: WaterfallDataPoint["type"];
  displayValue: number;
}) {
  const formatted = formatCurrency(displayValue);
  const labelX = x + width / 2;
  const labelY = y - 6;
  const fill =
    type === "negative" ? "#e8504a" : type === "total" ? "#3d7fff" : "#22c97a";

  return (
    <text
      x={labelX}
      y={labelY}
      textAnchor="middle"
      fill={fill}
      fontSize={10}
      fontFamily={MONO_FONT}
      style={{ fontVariantNumeric: "tabular-nums" }}
    >
      {formatted}
    </text>
  );
}

export function WaterfallChart({ data, height = 350 }: WaterfallChartProps) {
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

  const chartData = buildWaterfallData(data);

  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart
        data={chartData}
        margin={{ top: 24, right: 16, bottom: 0, left: 8 }}
        barCategoryGap="25%"
      >
        <CartesianGrid strokeDasharray="3 3" stroke={GRID_COLOR} vertical={false} />
        <XAxis
          dataKey="label"
          tick={{ fill: LABEL_COLOR, fontSize: 11, fontFamily: "inherit" }}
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
          cursor={{ fill: "rgba(255,255,255,0.04)" }}
          content={({ active, payload, label }) => {
            if (!active || !payload || !payload[0]) return null;
            const entry = payload[0].payload as WaterfallBarData;
            return (
              <ChartTooltip
                active={active}
                payload={[
                  {
                    name: entry.label,
                    value: entry.displayValue,
                    color: TYPE_COLORS[entry.type],
                  },
                ]}
                label={label as string}
                formatter={formatCurrency}
              />
            );
          }}
        />
        {/* Transparent offset bar — pushes visible bar to correct position */}
        <Bar dataKey="offset" stackId="waterfall" fill="transparent" />
        {/* Visible value bar */}
        <Bar dataKey="barValue" stackId="waterfall" radius={[3, 3, 0, 0]}>
          {chartData.map((entry, index) => (
            <Cell
              key={`cell-${index}`}
              fill={TYPE_COLORS[entry.type]}
              fillOpacity={0.85}
            />
          ))}
          <LabelList
            content={(props) => {
              const idx = props.index as number | undefined;
              const entry = typeof idx === "number" ? chartData[idx] : undefined;
              if (!entry) return null;

              const x = typeof props.x === "number" ? props.x : parseFloat(String(props.x ?? "0"));
              const y = typeof props.y === "number" ? props.y : parseFloat(String(props.y ?? "0"));
              const width = typeof props.width === "number" ? props.width : parseFloat(String(props.width ?? "0"));

              return (
                <ValueLabel
                  x={x}
                  y={y}
                  width={width}
                  type={entry.type}
                  displayValue={entry.displayValue}
                />
              );
            }}
          />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
