import * as React from "react";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type StatusVariant = "default" | "success" | "warning" | "danger" | "info" | "purple";

export interface StatusBadgeProps {
  status: string;
  variant?: StatusVariant;
  className?: string;
}

const STATUS_MAP: Record<string, StatusVariant> = {
  // Success states
  PASS: "success",
  LOCKED: "success",
  COMPLETE: "success",
  COMPLETED: "success",
  APPROVED: "success",
  ACTIVE: "success",
  CLOSED: "success",
  FUNDED: "success",
  // Danger states
  FAIL: "danger",
  DEAD: "danger",
  FAILED: "danger",
  REJECTED: "danger",
  OVERDUE: "danger",
  CANCELLED: "danger",
  // Warning states
  REVIEW: "warning",
  PENDING: "warning",
  UNDER_REVIEW: "warning",
  AMENDED: "warning",
  EXPIRING: "warning",
  WATCH: "warning",
  // Info states
  IN_PROGRESS: "info",
  DRAFT: "info",
  SCREENING: "info",
  UNDERWRITING: "info",
  DILIGENCE: "info",
  // Purple states
  PIPELINE: "purple",
  LOI: "purple",
  PSA: "purple",
};

const VARIANT_MAP: Record<StatusVariant, BadgeProps["variant"]> = {
  default: "secondary",
  success: "success",
  warning: "warning",
  danger: "destructive",
  info: "info",
  purple: "purple",
};

function formatLabel(status: string): string {
  return status
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function StatusBadge({ status, variant, className }: StatusBadgeProps) {
  const resolvedVariant: StatusVariant =
    variant ?? STATUS_MAP[status.toUpperCase()] ?? "default";
  const badgeVariant = VARIANT_MAP[resolvedVariant];

  return (
    <Badge variant={badgeVariant} className={cn("font-medium", className)}>
      {formatLabel(status)}
    </Badge>
  );
}
