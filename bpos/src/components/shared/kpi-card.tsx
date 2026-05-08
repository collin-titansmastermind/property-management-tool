import * as React from "react";
import { type LucideIcon, TrendingUp, TrendingDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";

interface SparklineProps {
  data: number[];
  className?: string;
}

function Sparkline({ data, className }: SparklineProps) {
  if (!data || data.length < 2) return null;

  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const width = 64;
  const height = 24;
  const stepX = width / (data.length - 1);

  const points = data
    .map((v, i) => {
      const x = i * stepX;
      const y = height - ((v - min) / range) * height;
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <svg
      width={width}
      height={height}
      className={cn("opacity-60", className)}
      aria-hidden="true"
    >
      <polyline
        points={points}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export interface KpiCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  trend?: { value: number; isPositive: boolean };
  icon?: LucideIcon;
  variant?: "default" | "success" | "warning" | "danger";
  sparklineData?: number[];
  className?: string;
}

const variantConfig = {
  default: {
    icon: "text-[#3d7fff] bg-[#3d7fff]/10",
    trend: { positive: "text-[#22c97a]", negative: "text-[#e8504a]" },
  },
  success: {
    icon: "text-[#22c97a] bg-[#22c97a]/10",
    trend: { positive: "text-[#22c97a]", negative: "text-[#e8504a]" },
  },
  warning: {
    icon: "text-[#f5a623] bg-[#f5a623]/10",
    trend: { positive: "text-[#22c97a]", negative: "text-[#e8504a]" },
  },
  danger: {
    icon: "text-[#e8504a] bg-[#e8504a]/10",
    trend: { positive: "text-[#22c97a]", negative: "text-[#e8504a]" },
  },
} as const;

export function KpiCard({
  title,
  value,
  subtitle,
  trend,
  icon: Icon,
  variant = "default",
  sparklineData,
  className,
}: KpiCardProps) {
  const config = variantConfig[variant];

  return (
    <Card className={cn("relative overflow-hidden", className)}>
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-[var(--muted-foreground)] uppercase tracking-wider mb-2 truncate">
              {title}
            </p>
            <p className="font-mono text-2xl font-semibold text-[var(--foreground)] leading-none tabular-nums">
              {value}
            </p>
            {subtitle && (
              <p className="mt-1.5 text-xs text-[var(--muted-foreground)] truncate">
                {subtitle}
              </p>
            )}
            {trend && (
              <div
                className={cn(
                  "mt-2 flex items-center gap-1 text-xs font-medium",
                  trend.isPositive ? config.trend.positive : config.trend.negative
                )}
              >
                {trend.isPositive ? (
                  <TrendingUp className="h-3 w-3" />
                ) : (
                  <TrendingDown className="h-3 w-3" />
                )}
                <span>
                  {trend.isPositive ? "+" : ""}
                  {trend.value}%
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-col items-end gap-2 shrink-0">
            {Icon && (
              <div className={cn("rounded-lg p-2", config.icon)}>
                <Icon className="h-4 w-4" />
              </div>
            )}
            {sparklineData && sparklineData.length >= 2 && (
              <div
                className={cn(
                  trend
                    ? trend.isPositive
                      ? "text-[#22c97a]"
                      : "text-[#e8504a]"
                    : "text-[var(--muted-foreground)]"
                )}
              >
                <Sparkline data={sparklineData} />
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
