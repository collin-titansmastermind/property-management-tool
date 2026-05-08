import * as React from "react";
import { type LucideIcon, Inbox } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  className?: string;
}

export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-4 py-12 px-6 text-center",
        className
      )}
    >
      <div className="rounded-full bg-[var(--muted)] p-4">
        <Icon className="h-8 w-8 text-[var(--muted-foreground)]" />
      </div>

      <div className="space-y-1.5 max-w-sm">
        <h3 className="text-sm font-semibold text-[var(--foreground)]">
          {title}
        </h3>
        {description && (
          <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">
            {description}
          </p>
        )}
      </div>

      {action && (
        <Button
          onClick={action.onClick}
          size="sm"
          className="mt-1"
        >
          {action.label}
        </Button>
      )}
    </div>
  );
}
