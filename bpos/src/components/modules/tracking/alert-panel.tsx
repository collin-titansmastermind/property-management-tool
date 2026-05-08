'use client';

import * as React from 'react';
import { X, AlertTriangle, Info, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { Alert } from '@/lib/seed-data';

// ── Types ───────────────────────────────────────────────────────────────────

interface AlertPanelProps {
  alerts: Alert[];
  className?: string;
}

// ── Helpers ─────────────────────────────────────────────────────────────────

const severityConfig = {
  HIGH: {
    icon: AlertCircle,
    color: 'text-[#e8504a]',
    bg: 'bg-[#e8504a]/10',
    border: 'border-[#e8504a]/20',
    badge: 'destructive' as const,
  },
  MEDIUM: {
    icon: AlertTriangle,
    color: 'text-[#f5a623]',
    bg: 'bg-[#f5a623]/10',
    border: 'border-[#f5a623]/20',
    badge: 'warning' as const,
  },
  LOW: {
    icon: Info,
    color: 'text-[#3d7fff]',
    bg: 'bg-[#3d7fff]/10',
    border: 'border-[#3d7fff]/20',
    badge: 'info' as const,
  },
} as const;

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function formatType(type: Alert['type']): string {
  return type.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
}

// ── Component ────────────────────────────────────────────────────────────────

export function AlertPanel({ alerts, className }: AlertPanelProps) {
  const [dismissed, setDismissed] = React.useState<Set<number>>(new Set());

  const visible = alerts.filter((a) => !dismissed.has(a.id));

  function dismiss(id: number) {
    setDismissed((prev) => new Set([...prev, id]));
  }

  return (
    <div className={cn('flex flex-col h-full', className)}>
      <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border)] shrink-0">
        <div>
          <h3 className="text-sm font-semibold text-[var(--foreground)]">Alert Log</h3>
          <p className="text-xs text-[var(--muted-foreground)]">
            {visible.length} active alert{visible.length !== 1 ? 's' : ''}
          </p>
        </div>
        {visible.some((a) => a.severity === 'HIGH') && (
          <Badge variant="destructive" className="text-xs">
            {visible.filter((a) => a.severity === 'HIGH').length} High
          </Badge>
        )}
      </div>

      <ScrollArea className="flex-1">
        {visible.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
            <div className="rounded-full bg-[var(--muted)] p-3 mb-3">
              <AlertTriangle className="h-5 w-5 text-[var(--muted-foreground)]" />
            </div>
            <p className="text-sm font-medium text-[var(--foreground)]">No active alerts</p>
            <p className="text-xs text-[var(--muted-foreground)] mt-1">All clear across portfolio</p>
          </div>
        ) : (
          <div className="p-3 space-y-2">
            {visible.map((alert) => {
              const config = severityConfig[alert.severity];
              const Icon = config.icon;
              return (
                <div
                  key={alert.id}
                  className={cn(
                    'rounded-lg border p-3 space-y-1.5 transition-opacity',
                    config.bg,
                    config.border
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 min-w-0 flex-1">
                      <Icon className={cn('h-3.5 w-3.5 mt-0.5 shrink-0', config.color)} />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-[var(--foreground)] truncate">
                          {formatType(alert.type)}
                        </p>
                        <p className="text-xs text-[var(--muted-foreground)] truncate">
                          {alert.propertyName}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => dismiss(alert.id)}
                      className="shrink-0 text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
                      aria-label="Dismiss alert"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                  <p className="text-xs text-[var(--foreground)] leading-relaxed pl-5">
                    {alert.message}
                  </p>
                  <div className="flex items-center justify-between pl-5">
                    <Badge variant={config.badge} className="text-[10px] px-1.5 py-0">
                      {alert.severity}
                    </Badge>
                    <span className="text-[10px] text-[var(--muted-foreground)] tabular-nums">
                      {timeAgo(alert.createdAt)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
