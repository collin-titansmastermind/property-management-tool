'use client';

import * as React from "react";
import { Flag, Paperclip, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

type ItemStatus = "pending" | "complete" | "flagged";

export interface ChecklistAttachment {
  name: string;
  url: string;
}

export interface ChecklistItemProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  notes?: string;
  onNotesChange?: (notes: string) => void;
  status?: ItemStatus;
  attachments?: ChecklistAttachment[];
  disabled?: boolean;
  className?: string;
}

const statusConfig: Record<ItemStatus, string> = {
  pending: "text-[var(--muted-foreground)]",
  complete: "text-[#22c97a]",
  flagged: "text-[#f5a623]",
};

export function ChecklistItem({
  label,
  checked,
  onChange,
  notes,
  onNotesChange,
  status = "pending",
  attachments,
  disabled = false,
  className,
}: ChecklistItemProps) {
  const [showNotes, setShowNotes] = React.useState(
    Boolean(notes && notes.length > 0)
  );
  const id = React.useId();

  const resolvedStatus: ItemStatus = checked ? "complete" : status;

  return (
    <div
      className={cn(
        "group rounded-md border border-transparent hover:border-[var(--border)] transition-colors p-2 -mx-2",
        disabled && "opacity-60 pointer-events-none",
        className
      )}
    >
      <div className="flex items-start gap-3">
        <Checkbox
          id={id}
          checked={checked}
          onCheckedChange={(val) => onChange(Boolean(val))}
          disabled={disabled}
          className="mt-0.5 shrink-0"
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 justify-between">
            <Label
              htmlFor={id}
              className={cn(
                "cursor-pointer text-sm leading-tight",
                checked
                  ? "line-through text-[var(--muted-foreground)]"
                  : "text-[var(--foreground)]"
              )}
            >
              {label}
            </Label>

            <div className="flex items-center gap-1.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
              {resolvedStatus === "flagged" && (
                <Flag
                  className={cn("h-3.5 w-3.5", statusConfig.flagged)}
                />
              )}
              {attachments && attachments.length > 0 && (
                <div className="flex items-center gap-1 text-[var(--muted-foreground)]">
                  <Paperclip className="h-3.5 w-3.5" />
                  <span className="text-xs">{attachments.length}</span>
                </div>
              )}
              {onNotesChange && (
                <button
                  type="button"
                  onClick={() => setShowNotes((v) => !v)}
                  className="text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
                  aria-label="Toggle notes"
                >
                  <ChevronDown
                    className={cn(
                      "h-3.5 w-3.5 transition-transform",
                      showNotes && "rotate-180"
                    )}
                  />
                </button>
              )}
            </div>
          </div>

          {showNotes && onNotesChange && (
            <textarea
              value={notes ?? ""}
              onChange={(e) => onNotesChange(e.target.value)}
              placeholder="Add a note..."
              rows={2}
              className={cn(
                "mt-2 w-full resize-none rounded-md border border-[var(--border)] bg-[var(--input)]",
                "px-2.5 py-1.5 text-xs text-[var(--foreground)] placeholder:text-[var(--muted-foreground)]",
                "focus:outline-none focus:ring-1 focus:ring-[var(--ring)]",
                "transition-colors"
              )}
            />
          )}

          {attachments && attachments.length > 0 && (
            <div className="mt-1.5 flex flex-wrap gap-1">
              {attachments.map((att, i) => (
                <a
                  key={i}
                  href={att.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs bg-[var(--secondary)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
                >
                  <Paperclip className="h-2.5 w-2.5" />
                  {att.name}
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
