'use client';

import * as React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronDown,
  DollarSign,
  FileText,
  Home,
  TrendingUp,
  Bell,
  CheckCircle2,
  Wrench,
  UserCheck,
} from 'lucide-react';
import { cn } from '@/lib/utils';

// ── Mock activity data ──────────────────────────────────────────────────────────

type ActivityEventType =
  | 'LEASE_SIGNED'
  | 'RENT_COLLECTED'
  | 'DEAL_UPDATED'
  | 'MAINTENANCE_COMPLETE'
  | 'TENANT_ONBOARDED'
  | 'NOI_UPDATED'
  | 'ALERT_RESOLVED'
  | 'REPORT_GENERATED';

interface ActivityEvent {
  id: string;
  type: ActivityEventType;
  description: string;
  property: string;
  user: string;
  timestamp: string; // ISO
}

const ACTIVITY_EVENTS: ActivityEvent[] = [
  {
    id: '1',
    type: 'LEASE_SIGNED',
    description: 'New lease signed for Unit 204',
    property: 'Sunset Ridge Apartments',
    user: 'Dana R.',
    timestamp: new Date(Date.now() - 18 * 60_000).toISOString(),
  },
  {
    id: '2',
    type: 'RENT_COLLECTED',
    description: 'April rent collected — $12,840 posted',
    property: 'Cedar Creek Village',
    user: 'System',
    timestamp: new Date(Date.now() - 2.5 * 60 * 60_000).toISOString(),
  },
  {
    id: '3',
    type: 'DEAL_UPDATED',
    description: '4455 N Loop Blvd moved to Underwriting',
    property: 'Deal Pipeline',
    user: 'Collin S.',
    timestamp: new Date(Date.now() - 4 * 60 * 60_000).toISOString(),
  },
  {
    id: '4',
    type: 'MAINTENANCE_COMPLETE',
    description: 'HVAC servicing completed — Unit 312',
    property: 'Maple Grove Residences',
    user: 'Mike T.',
    timestamp: new Date(Date.now() - 8 * 60 * 60_000).toISOString(),
  },
  {
    id: '5',
    type: 'TENANT_ONBOARDED',
    description: 'New tenant onboarded — Jennifer Williams',
    property: 'Ironwood Commons',
    user: 'Priya K.',
    timestamp: new Date(Date.now() - 1 * 24 * 60 * 60_000).toISOString(),
  },
  {
    id: '6',
    type: 'NOI_UPDATED',
    description: 'March NOI finalized — $48,220',
    property: 'Riverstone Flats',
    user: 'System',
    timestamp: new Date(Date.now() - 1.2 * 24 * 60 * 60_000).toISOString(),
  },
  {
    id: '7',
    type: 'ALERT_RESOLVED',
    description: 'Delinquency alert cleared — balance paid in full',
    property: 'Timberline Heights',
    user: 'Dana R.',
    timestamp: new Date(Date.now() - 2 * 24 * 60 * 60_000).toISOString(),
  },
  {
    id: '8',
    type: 'REPORT_GENERATED',
    description: 'Q1 portfolio report exported',
    property: 'All Properties',
    user: 'Collin S.',
    timestamp: new Date(Date.now() - 3 * 24 * 60 * 60_000).toISOString(),
  },
];

// ── Event icon map ──────────────────────────────────────────────────────────────

const EVENT_CONFIG: Record<
  ActivityEventType,
  { icon: React.ElementType; iconBg: string; iconColor: string }
> = {
  LEASE_SIGNED:          { icon: FileText,      iconBg: 'bg-[var(--info)]/10',       iconColor: 'text-[var(--info)]' },
  RENT_COLLECTED:        { icon: DollarSign,    iconBg: 'bg-[var(--success)]/10',    iconColor: 'text-[var(--success)]' },
  DEAL_UPDATED:          { icon: TrendingUp,    iconBg: 'bg-primary/10',             iconColor: 'text-primary' },
  MAINTENANCE_COMPLETE:  { icon: Wrench,        iconBg: 'bg-[var(--warning)]/10',    iconColor: 'text-[var(--warning)]' },
  TENANT_ONBOARDED:      { icon: UserCheck,     iconBg: 'bg-[var(--success)]/10',    iconColor: 'text-[var(--success)]' },
  NOI_UPDATED:           { icon: Home,          iconBg: 'bg-primary/10',             iconColor: 'text-primary' },
  ALERT_RESOLVED:        { icon: CheckCircle2,  iconBg: 'bg-[var(--success)]/10',    iconColor: 'text-[var(--success)]' },
  REPORT_GENERATED:      { icon: Bell,          iconBg: 'bg-[var(--muted)]',         iconColor: 'text-muted-foreground' },
};

// ── Relative time ───────────────────────────────────────────────────────────────

function relativeTime(iso: string): string {
  const delta = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(delta / 60_000);
  if (minutes < 1)  return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24)   return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

// ── Activity row ────────────────────────────────────────────────────────────────

function ActivityRow({ event }: { event: ActivityEvent }) {
  const config = EVENT_CONFIG[event.type];
  const Icon = config.icon;

  return (
    <div className="flex items-start gap-3 py-3">
      <div
        className={cn(
          'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full',
          config.iconBg
        )}
      >
        <Icon className={cn('h-3.5 w-3.5', config.iconColor)} aria-hidden="true" />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-sm text-foreground leading-snug">{event.description}</p>
        <div className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
          <span className="truncate">{event.property}</span>
          <span aria-hidden="true">·</span>
          <span className="shrink-0">{event.user}</span>
        </div>
      </div>

      <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums mt-0.5">
        {relativeTime(event.timestamp)}
      </span>
    </div>
  );
}

// ── Component ───────────────────────────────────────────────────────────────────

export interface ActivityFeedProps {
  className?: string;
  defaultExpanded?: boolean;
}

export function ActivityFeed({ className, defaultExpanded = false }: ActivityFeedProps) {
  const [isExpanded, setIsExpanded] = React.useState(defaultExpanded);

  return (
    <div
      className={cn(
        'rounded-xl border border-border bg-card overflow-hidden',
        className
      )}
    >
      {/* Toggle header */}
      <button
        type="button"
        onClick={() => setIsExpanded((prev) => !prev)}
        className={cn(
          'flex w-full items-center justify-between px-5 py-4',
          'text-left transition-colors hover:bg-muted/30',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
        )}
        aria-expanded={isExpanded}
        aria-controls="activity-feed-content"
      >
        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold text-foreground">Recent Activity</span>
          <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
            {ACTIVITY_EVENTS.length} events
          </span>
        </div>

        <motion.div
          animate={{ rotate: isExpanded ? 180 : 0 }}
          transition={{ duration: 0.2, ease: 'easeInOut' }}
        >
          <ChevronDown
            className="h-4 w-4 text-muted-foreground"
            aria-hidden="true"
          />
        </motion.div>
      </button>

      {/* Collapsible content */}
      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.div
            id="activity-feed-content"
            key="feed-content"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeInOut' }}
            style={{ overflow: 'hidden' }}
          >
            <div className="border-t border-border px-5">
              {ACTIVITY_EVENTS.map((event, index) => (
                <React.Fragment key={event.id}>
                  <ActivityRow event={event} />
                  {index < ACTIVITY_EVENTS.length - 1 && (
                    <div className="h-px bg-border" aria-hidden="true" />
                  )}
                </React.Fragment>
              ))}
            </div>

            <div className="border-t border-border px-5 py-3">
              <button
                type="button"
                className="text-xs font-medium text-primary hover:text-primary/80 transition-colors focus-visible:outline-none"
              >
                View full activity log
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
