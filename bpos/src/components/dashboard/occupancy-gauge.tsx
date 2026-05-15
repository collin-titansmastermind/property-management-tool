'use client';

import * as React from 'react';
import { MetricCard } from './metric-card';
import { cn } from '@/lib/utils';

// ── SVG Circular progress ring ──────────────────────────────────────────────────

interface ProgressRingProps {
  percentage: number; // 0–100
  size?: number;
  strokeWidth?: number;
  color: string;
  trackColor?: string;
}

function ProgressRing({
  percentage,
  size = 96,
  strokeWidth = 8,
  color,
  trackColor = 'var(--muted)',
}: ProgressRingProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(100, Math.max(0, percentage)) / 100) * circumference;

  // Center the svg
  const center = size / 2;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      aria-label={`${percentage.toFixed(1)}% occupancy`}
      role="img"
      style={{ transform: 'rotate(-90deg)' }}
    >
      {/* Track */}
      <circle
        cx={center}
        cy={center}
        r={radius}
        fill="none"
        stroke={trackColor}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
      {/* Progress arc */}
      <circle
        cx={center}
        cy={center}
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        style={{ transition: 'stroke-dashoffset 0.8s ease' }}
      />
    </svg>
  );
}

// ── Color logic ─────────────────────────────────────────────────────────────────

function gaugeColor(pct: number): string {
  if (pct >= 90) return 'var(--success)';
  if (pct >= 80) return 'var(--warning)';
  return 'var(--danger)';
}

// ── Props & Component ───────────────────────────────────────────────────────────

export interface OccupancyGaugeProps {
  occupancyRate: number; // 0–100
  vacantUnits: number;
  totalUnits: number;
  avgDaysOnMarket?: number;
  isLoading?: boolean;
  className?: string;
}

export function OccupancyGauge({
  occupancyRate,
  vacantUnits,
  totalUnits,
  avgDaysOnMarket = 24,
  isLoading,
  className,
}: OccupancyGaugeProps) {
  const color = gaugeColor(occupancyRate);
  const statusLabel =
    occupancyRate >= 90 ? 'Healthy' : occupancyRate >= 80 ? 'Moderate' : 'Attention needed';

  return (
    <MetricCard
      title="Portfolio Occupancy"
      value={`${occupancyRate.toFixed(1)}%`}
      subtitle={statusLabel}
      isLoading={isLoading}
      className={cn('h-full', className)}
      visual={
        <div className="flex items-center gap-5">
          {/* Ring gauge */}
          <div className="relative shrink-0">
            <ProgressRing
              percentage={occupancyRate}
              size={88}
              strokeWidth={9}
              color={color}
            />
            {/* Center label */}
            <div
              className="absolute inset-0 flex flex-col items-center justify-center"
              aria-hidden="true"
            >
              <span
                className="font-mono text-base font-bold leading-none tabular-nums"
                style={{ color }}
              >
                {occupancyRate.toFixed(0)}%
              </span>
            </div>
          </div>

          {/* Stats */}
          <div className="flex flex-col gap-2.5">
            <div>
              <p className="text-[11px] text-muted-foreground">Vacant units</p>
              <p className="font-mono text-lg font-semibold text-foreground tabular-nums">
                {vacantUnits}
                <span className="ml-1 text-xs text-muted-foreground font-normal">
                  / {totalUnits}
                </span>
              </p>
            </div>
            <div>
              <p className="text-[11px] text-muted-foreground">Avg days vacant</p>
              <p className="font-mono text-lg font-semibold text-foreground tabular-nums">
                {avgDaysOnMarket}
                <span className="ml-1 text-xs text-muted-foreground font-normal">days</span>
              </p>
            </div>
          </div>
        </div>
      }
    />
  );
}
