"use client";

import * as React from "react";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { ChartTooltip } from "./chart-tooltip";

export interface RentDonutDataPoint {
  unitType: string;
  avgRent: number;
  count: number;
}

export interface RentDonutProps {
  data: RentDonutDataPoint[];
  height?: number;
}

const PALETTE = ["#3d7fff", "#22c97a", "#f5a623", "#9b7aff", "#2ec4b6", "#e8504a"];
const LABEL_COLOR = "#8c939e";

function formatCurrency(value: number): string {
  if (Math.abs(value) >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
  if (Math.abs(value) >= 1_000) return `$${(value / 1_000).toFixed(0)}K`;
  return `$${value.toLocaleString()}`;
}

export function RentDonut({ data, height = 250 }: RentDonutProps) {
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

  // Weight slices by total rent contribution (avgRent * count)
  const chartData = data.map((d, i) => ({
    name: d.unitType,
    value: d.avgRent * d.count,
    avgRent: d.avgRent,
    count: d.count,
    color: PALETTE[i % PALETTE.length],
  }));

  const outerRadius = Math.min(height / 2 - 16, 80);
  const innerRadius = Math.round(outerRadius * 0.6);

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 16, height }}>
      <div style={{ flex: "0 0 auto", width: outerRadius * 2 + 16, height }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData}
              cx="50%"
              cy="50%"
              innerRadius={innerRadius}
              outerRadius={outerRadius}
              paddingAngle={2}
              dataKey="value"
              startAngle={90}
              endAngle={-270}
              strokeWidth={0}
              isAnimationActive
              animationBegin={0}
              animationDuration={700}
              animationEasing="ease-out"
            >
              {chartData.map((entry) => (
                <Cell key={entry.name} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload || !payload[0]) return null;
                const entry = payload[0].payload as typeof chartData[0];
                return (
                  <ChartTooltip
                    active={active}
                    payload={[
                      { name: "Avg Rent", value: entry.avgRent, color: entry.color },
                      { name: "Units", value: entry.count, color: entry.color },
                    ]}
                    label={entry.name}
                    formatter={(value, name) =>
                      name === "Avg Rent" ? formatCurrency(value) : `${value}`
                    }
                  />
                );
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      {/* Legend */}
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          gap: 6,
          overflow: "hidden",
        }}
      >
        {chartData.map((entry) => (
          <div
            key={entry.name}
            style={{ display: "flex", alignItems: "center", gap: 8, overflow: "hidden" }}
          >
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: "50%",
                backgroundColor: entry.color,
                flexShrink: 0,
              }}
            />
            <span
              style={{
                flex: 1,
                fontSize: 12,
                color: LABEL_COLOR,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {entry.name}
            </span>
            <span
              style={{
                fontSize: 12,
                color: "#e8eaed",
                fontFamily: "var(--font-mono, monospace)",
                fontVariantNumeric: "tabular-nums",
                flexShrink: 0,
              }}
            >
              {formatCurrency(entry.avgRent)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
