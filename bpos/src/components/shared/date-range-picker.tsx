'use client';

import * as React from "react";
import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/label";

export interface DateRange {
  start: string;
  end: string;
}

export interface DateRangePickerProps {
  start: string;
  end: string;
  onChange: (range: DateRange) => void;
  className?: string;
  minMonth?: string;
  maxMonth?: string;
}

function generateMonthOptions(
  minMonth?: string,
  maxMonth?: string
): { value: string; label: string }[] {
  const options: { value: string; label: string }[] = [];
  const now = new Date();
  // Generate 4 years back to 2 years forward
  const startYear = now.getFullYear() - 4;
  const endYear = now.getFullYear() + 2;

  for (let year = startYear; year <= endYear; year++) {
    for (let month = 1; month <= 12; month++) {
      const value = `${year}-${String(month).padStart(2, "0")}`;
      if (minMonth && value < minMonth) continue;
      if (maxMonth && value > maxMonth) continue;
      const label = new Date(year, month - 1).toLocaleDateString("en-US", {
        month: "short",
        year: "numeric",
      });
      options.push({ value, label });
    }
  }
  return options;
}

export function DateRangePicker({
  start,
  end,
  onChange,
  className,
  minMonth,
  maxMonth,
}: DateRangePickerProps) {
  const months = React.useMemo(
    () => generateMonthOptions(minMonth, maxMonth),
    [minMonth, maxMonth]
  );

  function handleStartChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const newStart = e.target.value;
    // Clamp end to be >= start
    const newEnd = end < newStart ? newStart : end;
    onChange({ start: newStart, end: newEnd });
  }

  function handleEndChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const newEnd = e.target.value;
    // Clamp start to be <= end
    const newStart = start > newEnd ? newEnd : start;
    onChange({ start: newStart, end: newEnd });
  }

  const selectClass = cn(
    "flex h-9 w-full rounded-md border border-[var(--border)] bg-[var(--input)] px-3 py-2",
    "text-sm text-[var(--foreground)]",
    "focus:outline-none focus:ring-2 focus:ring-[var(--ring)] focus:border-[var(--primary)]",
    "disabled:cursor-not-allowed disabled:opacity-50",
    "appearance-none cursor-pointer"
  );

  return (
    <div className={cn("flex items-end gap-3", className)}>
      <div className="flex flex-col gap-1.5 flex-1">
        <Label className="text-xs text-[var(--muted-foreground)]">From</Label>
        <select
          value={start}
          onChange={handleStartChange}
          className={selectClass}
          aria-label="Start month"
        >
          {months.map(({ value, label }) => (
            <option
              key={value}
              value={value}
              disabled={value > end}
              style={{ background: "var(--popover)" }}
            >
              {label}
            </option>
          ))}
        </select>
      </div>

      <div className="pb-2 text-[var(--muted-foreground)] text-sm shrink-0">
        to
      </div>

      <div className="flex flex-col gap-1.5 flex-1">
        <Label className="text-xs text-[var(--muted-foreground)]">To</Label>
        <select
          value={end}
          onChange={handleEndChange}
          className={selectClass}
          aria-label="End month"
        >
          {months.map(({ value, label }) => (
            <option
              key={value}
              value={value}
              disabled={value < start}
              style={{ background: "var(--popover)" }}
            >
              {label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
