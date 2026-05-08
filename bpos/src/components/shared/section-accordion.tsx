import * as React from "react";
import { cn } from "@/lib/utils";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";

export interface SectionAccordionProps {
  title: string;
  count?: number;
  progress?: number;
  defaultOpen?: boolean;
  children: React.ReactNode;
  className?: string;
}

export function SectionAccordion({
  title,
  count,
  progress,
  defaultOpen = false,
  children,
  className,
}: SectionAccordionProps) {
  return (
    <Accordion
      type="single"
      collapsible
      defaultValue={defaultOpen ? "section" : undefined}
      className={cn("w-full", className)}
    >
      <AccordionItem
        value="section"
        className="border border-[var(--border)] rounded-lg overflow-hidden"
      >
        <AccordionTrigger className="px-4 hover:no-underline hover:bg-[var(--muted)]/50 rounded-t-lg data-[state=closed]:rounded-lg transition-colors group">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <span className="font-medium text-sm text-[var(--foreground)] truncate">
              {title}
            </span>
            {count !== undefined && (
              <Badge variant="secondary" className="text-xs shrink-0">
                {count}
              </Badge>
            )}
            {progress !== undefined && (
              <div className="flex items-center gap-2 ml-auto mr-3 shrink-0">
                <Progress value={progress} className="w-20 h-1.5" />
                <span className="text-xs text-[var(--muted-foreground)] tabular-nums w-8 text-right">
                  {Math.round(progress)}%
                </span>
              </div>
            )}
          </div>
        </AccordionTrigger>
        <AccordionContent className="border-t border-[var(--border)] bg-[var(--background)]">
          <div className="px-4 py-3">{children}</div>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}
