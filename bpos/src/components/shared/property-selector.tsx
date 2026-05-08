'use client';

import * as React from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";

export interface PropertyOption {
  id: number;
  name: string;
}

export interface PropertySelectorProps {
  properties: PropertyOption[];
  selected: number[];
  onChange: (ids: number[]) => void;
  placeholder?: string;
  className?: string;
}

export function PropertySelector({
  properties,
  selected,
  onChange,
  placeholder = "Select properties...",
  className,
}: PropertySelectorProps) {
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState("");

  const filtered = React.useMemo(() => {
    if (!search.trim()) return properties;
    const q = search.toLowerCase();
    return properties.filter((p) => p.name.toLowerCase().includes(q));
  }, [properties, search]);

  function toggle(id: number) {
    if (selected.includes(id)) {
      onChange(selected.filter((s) => s !== id));
    } else {
      onChange([...selected, id]);
    }
  }

  function clearAll(e: React.MouseEvent) {
    e.stopPropagation();
    onChange([]);
  }

  const selectedProperties = properties.filter((p) => selected.includes(p.id));
  const hasSelection = selected.length > 0;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          aria-label={placeholder}
          className={cn(
            "min-w-[200px] justify-between font-normal",
            !hasSelection && "text-[var(--muted-foreground)]",
            className
          )}
        >
          <span className="flex items-center gap-1.5 min-w-0 flex-1 truncate">
            {hasSelection ? (
              <>
                <span className="truncate">
                  {selectedProperties.length === 1
                    ? selectedProperties[0].name
                    : `${selectedProperties.length} properties`}
                </span>
              </>
            ) : (
              placeholder
            )}
          </span>
          <div className="flex items-center gap-1 shrink-0 ml-2">
            {hasSelection && (
              <span
                role="button"
                tabIndex={0}
                onClick={clearAll}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") clearAll(e as unknown as React.MouseEvent);
                }}
                className="rounded text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
                aria-label="Clear selection"
              >
                <X className="h-3.5 w-3.5" />
              </span>
            )}
            <ChevronDown
              className={cn(
                "h-4 w-4 text-[var(--muted-foreground)] transition-transform",
                open && "rotate-180"
              )}
            />
          </div>
        </Button>
      </PopoverTrigger>

      <PopoverContent
        className="w-[280px] p-0"
        align="start"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        <div className="p-2 border-b border-[var(--border)]">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--muted-foreground)] pointer-events-none" />
            <Input
              placeholder="Search properties..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-8 pl-8 text-sm"
            />
          </div>
        </div>

        <div className="p-1.5">
          {hasSelection && (
            <button
              type="button"
              onClick={() => onChange([])}
              className="w-full text-left px-2 py-1.5 text-xs text-[var(--muted-foreground)] hover:text-[var(--danger)] transition-colors rounded"
            >
              Clear all ({selected.length} selected)
            </button>
          )}

          <ScrollArea className="max-h-56">
            {filtered.length === 0 ? (
              <p className="px-2 py-4 text-center text-sm text-[var(--muted-foreground)]">
                No properties found.
              </p>
            ) : (
              filtered.map((property) => {
                const isChecked = selected.includes(property.id);
                return (
                  <label
                    key={property.id}
                    className={cn(
                      "flex items-center gap-2.5 rounded-md px-2 py-2 cursor-pointer text-sm transition-colors",
                      "hover:bg-[var(--secondary)]",
                      isChecked && "text-[var(--foreground)]",
                      !isChecked && "text-[var(--muted-foreground)]"
                    )}
                  >
                    <Checkbox
                      checked={isChecked}
                      onCheckedChange={() => toggle(property.id)}
                      className="shrink-0"
                    />
                    <span className="truncate">{property.name}</span>
                    {isChecked && (
                      <Check className="h-3.5 w-3.5 text-[var(--primary)] ml-auto shrink-0" />
                    )}
                  </label>
                );
              })
            )}
          </ScrollArea>
        </div>

        {hasSelection && (
          <div className="border-t border-[var(--border)] p-2">
            <div className="flex flex-wrap gap-1">
              {selectedProperties.map((p) => (
                <Badge
                  key={p.id}
                  variant="secondary"
                  className="text-xs gap-1 pr-1"
                >
                  {p.name}
                  <button
                    type="button"
                    onClick={() => toggle(p.id)}
                    className="text-[var(--muted-foreground)] hover:text-[var(--foreground)] ml-0.5"
                    aria-label={`Remove ${p.name}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
