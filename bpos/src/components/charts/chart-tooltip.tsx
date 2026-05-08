"use client";

import * as React from "react";

export interface ChartTooltipProps {
  active?: boolean;
  payload?: Array<{
    name: string;
    value: number;
    color?: string;
    dataKey?: string;
  }>;
  label?: string;
  formatter?: (value: number, name: string) => string;
}

const DEFAULT_FORMATTER = (value: number): string =>
  value.toLocaleString("en-US", { maximumFractionDigits: 2 });

export function ChartTooltip({
  active,
  payload,
  label,
  formatter,
}: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  const fmt = formatter ?? DEFAULT_FORMATTER;

  return (
    <div
      style={{
        backgroundColor: "#1a1e25",
        border: "1px solid rgba(255,255,255,0.12)",
        borderRadius: "8px",
        padding: "10px 14px",
        fontSize: "12px",
        fontFamily: "inherit",
        lineHeight: 1.6,
        boxShadow: "0 4px 16px rgba(0,0,0,0.4)",
        minWidth: 120,
      }}
    >
      {label && (
        <p
          style={{
            color: "#8c939e",
            marginBottom: 6,
            fontWeight: 500,
            textTransform: "uppercase",
            letterSpacing: "0.05em",
            fontSize: 11,
          }}
        >
          {label}
        </p>
      )}
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        {payload.map((entry, index) => (
          <div
            key={`${entry.dataKey ?? entry.name}-${index}`}
            style={{ display: "flex", alignItems: "center", gap: 8 }}
          >
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: "50%",
                backgroundColor: entry.color ?? "#3d7fff",
                flexShrink: 0,
              }}
            />
            <span style={{ color: "#8c939e", flex: 1 }}>{entry.name}</span>
            <span
              style={{
                color: "#e8eaed",
                fontFamily: "var(--font-mono, monospace)",
                fontVariantNumeric: "tabular-nums",
                fontWeight: 500,
              }}
            >
              {fmt(entry.value, entry.name)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
