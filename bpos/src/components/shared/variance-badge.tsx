import * as React from "react";
import { TrendingUp, TrendingDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface VarianceBadgeProps {
  actual: number;
  budget: number;
  format?: "percent" | "currency" | "number";
  /** When true, being over budget is favorable (e.g. revenue). Default false (expense view). */
  higherIsBetter?: boolean;
  className?: string;
}

function formatValue(
  value: number,
  format: "percent" | "currency" | "number"
): string {
  const abs = Math.abs(value);
  if (format === "percent") {
    return `${abs.toFixed(1)}%`;
  }
  if (format === "currency") {
    if (abs >= 1_000_000) return `$${(abs / 1_000_000).toFixed(1)}M`;
    if (abs >= 1_000) return `$${(abs / 1_000).toFixed(0)}K`;
    return `$${abs.toLocaleString()}`;
  }
  return abs.toLocaleString();
}

export function VarianceBadge({
  actual,
  budget,
  format = "currency",
  higherIsBetter = false,
  className,
}: VarianceBadgeProps) {
  if (budget === 0) {
    return (
      <span className={cn("text-xs text-[var(--muted-foreground)]", className)}>
        —
      </span>
    );
  }

  const rawVariance =
    format === "percent"
      ? ((actual - budget) / Math.abs(budget)) * 100
      : actual - budget;

  const isPositiveDelta = rawVariance > 0;
  const isFavorable = higherIsBetter ? isPositiveDelta : !isPositiveDelta;

  const colorClass = isFavorable
    ? "text-[#22c97a] bg-[#22c97a]/10"
    : "text-[#e8504a] bg-[#e8504a]/10";

  const prefix = isPositiveDelta ? "+" : "-";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium tabular-nums",
        colorClass,
        className
      )}
    >
      {isFavorable ? (
        <TrendingUp className="h-3 w-3" />
      ) : (
        <TrendingDown className="h-3 w-3" />
      )}
      {prefix}
      {formatValue(rawVariance, format)}
    </span>
  );
}
