import * as React from "react";
import { Lock, Clock, AlertTriangle, FileEdit, CheckCircle2, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

type SignoffState = "DRAFT" | "PENDING" | "LOCKED" | "AMENDED";

export interface ApprovalEntry {
  department: string;
  isApproved: boolean;
}

export interface SignoffBannerProps {
  state: SignoffState;
  lockedAt?: string;
  lockedBy?: string;
  approvals?: ApprovalEntry[];
  className?: string;
}

const stateConfig: Record<
  SignoffState,
  { icon: React.ElementType; label: string; color: string; bg: string; border: string }
> = {
  DRAFT: {
    icon: FileEdit,
    label: "Draft",
    color: "text-[var(--muted-foreground)]",
    bg: "bg-[var(--muted)]",
    border: "border-[var(--border)]",
  },
  PENDING: {
    icon: Clock,
    label: "Pending Approval",
    color: "text-[#f5a623]",
    bg: "bg-[#f5a623]/10",
    border: "border-[#f5a623]/30",
  },
  LOCKED: {
    icon: Lock,
    label: "Locked",
    color: "text-[#22c97a]",
    bg: "bg-[#22c97a]/10",
    border: "border-[#22c97a]/30",
  },
  AMENDED: {
    icon: AlertTriangle,
    label: "Amended",
    color: "text-[#9b7aff]",
    bg: "bg-[#9b7aff]/10",
    border: "border-[#9b7aff]/30",
  },
};

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export function SignoffBanner({
  state,
  lockedAt,
  lockedBy,
  approvals,
  className,
}: SignoffBannerProps) {
  const config = stateConfig[state];
  const Icon = config.icon;

  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-4 rounded-lg border px-4 py-3",
        config.bg,
        config.border,
        className
      )}
      role="status"
      aria-label={`Document status: ${config.label}`}
    >
      <div className={cn("flex items-center gap-2 font-medium text-sm", config.color)}>
        <Icon className="h-4 w-4 shrink-0" />
        <span>{config.label}</span>
      </div>

      {(lockedAt || lockedBy) && (
        <div className="flex items-center gap-1.5 text-xs text-[var(--muted-foreground)]">
          {lockedBy && <span className="font-medium text-[var(--foreground)]">{lockedBy}</span>}
          {lockedAt && <span>{lockedBy ? "·" : ""} {formatDate(lockedAt)}</span>}
        </div>
      )}

      {approvals && approvals.length > 0 && (
        <div className="flex items-center gap-2 ml-auto flex-wrap">
          {approvals.map((approval) => (
            <div
              key={approval.department}
              className="flex items-center gap-1.5 text-xs"
              title={`${approval.department}: ${approval.isApproved ? "Approved" : "Pending"}`}
            >
              {approval.isApproved ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-[#22c97a] shrink-0" />
              ) : (
                <XCircle className="h-3.5 w-3.5 text-[var(--muted-foreground)] shrink-0" />
              )}
              <span
                className={cn(
                  "font-medium",
                  approval.isApproved
                    ? "text-[var(--foreground)]"
                    : "text-[var(--muted-foreground)]"
                )}
              >
                {approval.department}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
