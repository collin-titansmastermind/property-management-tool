"use client";

import * as React from "react";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { ChartTooltip, type ChartTooltipProps } from "./chart-tooltip";

export interface OccupancyDonutProps {
  occupied: number;
  vacant: number;
  height?: number;
}

const OCCUPIED_COLOR = "#22c97a";
const VACANT_COLOR = "#22272f";
const LABEL_COLOR = "#8c939e";

export function OccupancyDonut({ occupied, vacant, height = 250 }: OccupancyDonutProps) {
  const total = occupied + vacant;

  if (total === 0) {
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

  const occupancyPct = Math.round((occupied / total) * 100);

  const chartData = [
    { name: "Occupied", value: occupied, color: OCCUPIED_COLOR },
    { name: "Vacant", value: vacant, color: VACANT_COLOR },
  ];

  const outerRadius = Math.min(height / 2 - 16, 90);
  const innerRadius = Math.round(outerRadius * 0.62);

  return (
    <div style={{ position: "relative", height }}>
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
            content={({ active, payload }) => (
              <ChartTooltip
                active={active}
                payload={payload as unknown as ChartTooltipProps["payload"]}
                formatter={(value) => `${value} units`}
              />
            )}
          />
        </PieChart>
      </ResponsiveContainer>

      {/* Center label */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          pointerEvents: "none",
        }}
      >
        <span
          style={{
            fontSize: 28,
            fontWeight: 600,
            color: "#e8eaed",
            fontFamily: "var(--font-mono, monospace)",
            fontVariantNumeric: "tabular-nums",
            lineHeight: 1,
          }}
        >
          {occupancyPct}%
        </span>
        <span
          style={{
            fontSize: 11,
            color: LABEL_COLOR,
            marginTop: 4,
            letterSpacing: "0.05em",
            textTransform: "uppercase",
          }}
        >
          Occupancy
        </span>
      </div>
    </div>
  );
}
