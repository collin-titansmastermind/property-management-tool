'use client';

import * as React from 'react';
import { SectionAccordion } from '@/components/shared/section-accordion';
import { ChecklistItem } from '@/components/shared/checklist-item';
import type { DiligenceCategory, DiligenceItem } from '@/lib/seed-data';

// ── Types ──────────────────────────────────────────────────────────────────────

interface DiligenceChecklistProps {
  categories: DiligenceCategory[];
  onChange: (updated: DiligenceCategory[]) => void;
  disabled?: boolean;
}

// ── Helpers ────────────────────────────────────────────────────────────────────

function categoryProgress(items: DiligenceItem[]): number {
  if (items.length === 0) return 0;
  const checked = items.filter((i) => i.checked).length;
  return (checked / items.length) * 100;
}

// ── Component ──────────────────────────────────────────────────────────────────

export function DiligenceChecklist({
  categories,
  onChange,
  disabled = false,
}: DiligenceChecklistProps) {
  function updateItem(
    catKey: string,
    itemId: string,
    updates: Partial<DiligenceItem>
  ) {
    onChange(
      categories.map((cat) => {
        if (cat.key !== catKey) return cat;
        return {
          ...cat,
          items: cat.items.map((item) =>
            item.id === itemId ? { ...item, ...updates } : item
          ),
        };
      })
    );
  }

  return (
    <div className="space-y-3">
      {categories.map((category) => {
        const checked = category.items.filter((i) => i.checked).length;
        const total = category.items.length;
        const progress = categoryProgress(category.items);

        return (
          <SectionAccordion
            key={category.key}
            title={category.label}
            count={total}
            progress={progress}
            defaultOpen={progress < 100 && progress > 0}
          >
            <div className="space-y-1 py-1">
              {category.items.map((item) => (
                <ChecklistItem
                  key={item.id}
                  label={item.label}
                  checked={item.checked}
                  onChange={(checked) =>
                    updateItem(category.key, item.id, {
                      checked,
                      status: checked ? 'complete' : item.status === 'complete' ? 'pending' : item.status,
                    })
                  }
                  notes={item.notes}
                  onNotesChange={(notes) =>
                    updateItem(category.key, item.id, { notes })
                  }
                  status={item.status}
                  disabled={disabled}
                />
              ))}
            </div>

            {/* Category progress footer */}
            <div className="mt-2 flex items-center justify-between border-t border-[var(--border)] pt-2">
              <span className="text-xs text-[var(--muted-foreground)]">
                {checked} of {total} completed
              </span>
              {checked === total && total > 0 && (
                <span className="text-xs font-medium text-[#22c97a]">
                  Section complete
                </span>
              )}
            </div>
          </SectionAccordion>
        );
      })}
    </div>
  );
}
