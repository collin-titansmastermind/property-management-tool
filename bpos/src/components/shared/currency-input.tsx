'use client';

import * as React from "react";
import { cn } from "@/lib/utils";

export interface CurrencyInputProps {
  value: number;
  onChange: (value: number) => void;
  prefix?: string;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
  id?: string;
  name?: string;
}

function formatDisplay(value: number, prefix: string): string {
  if (isNaN(value) || value === 0) return "";
  return `${prefix}${value.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

function parseRaw(raw: string, prefix: string): number {
  const stripped = raw.replace(prefix, "").replace(/,/g, "").trim();
  const parsed = parseFloat(stripped);
  return isNaN(parsed) ? 0 : parsed;
}

export function CurrencyInput({
  value,
  onChange,
  prefix = "$",
  disabled = false,
  placeholder = "$0",
  className,
  id,
  name,
}: CurrencyInputProps) {
  const [displayValue, setDisplayValue] = React.useState(
    () => formatDisplay(value, prefix)
  );
  const [isFocused, setIsFocused] = React.useState(false);

  // Sync external value changes when not focused
  React.useEffect(() => {
    if (!isFocused) {
      setDisplayValue(formatDisplay(value, prefix));
    }
  }, [value, prefix, isFocused]);

  function handleFocus() {
    setIsFocused(true);
    // Strip formatting, show raw number
    if (value !== 0) {
      setDisplayValue(String(value));
    } else {
      setDisplayValue("");
    }
  }

  function handleBlur() {
    setIsFocused(false);
    const parsed = parseRaw(displayValue, prefix);
    onChange(parsed);
    setDisplayValue(formatDisplay(parsed, prefix));
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    // Allow digits, decimal point, and minus
    const raw = e.target.value.replace(/[^0-9.-]/g, "");
    setDisplayValue(raw);
  }

  return (
    <input
      id={id}
      name={name}
      type="text"
      inputMode="decimal"
      value={displayValue}
      placeholder={placeholder}
      disabled={disabled}
      onFocus={handleFocus}
      onBlur={handleBlur}
      onChange={handleChange}
      className={cn(
        "flex h-9 w-full rounded-md border border-[var(--border)] bg-[var(--input)] px-3 py-2",
        "text-sm text-right font-mono text-[var(--foreground)] tabular-nums",
        "placeholder:text-[var(--muted-foreground)]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:border-[var(--primary)]",
        "disabled:cursor-not-allowed disabled:opacity-50",
        "transition-colors",
        className
      )}
    />
  );
}
