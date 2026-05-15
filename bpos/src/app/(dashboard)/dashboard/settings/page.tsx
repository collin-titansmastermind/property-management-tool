'use client';

import * as React from 'react';
import {
  Settings,
  Users,
  Building2,
  Bell,
  Plug,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { GeneralSettings } from '@/components/settings/general-settings';
import { UsersSettings } from '@/components/settings/users-settings';
import { PropertiesSettings } from '@/components/settings/properties-settings';
import { AlertsSettings } from '@/components/settings/alerts-settings';
import { IntegrationsSettings } from '@/components/settings/integrations-settings';

// ── Nav config ─────────────────────────────────────────────────────────────────

type SectionId = 'general' | 'users' | 'properties' | 'alerts' | 'integrations';

const NAV_ITEMS: {
  id: SectionId;
  label: string;
  icon: React.ElementType;
  description: string;
}[] = [
  {
    id: 'general',
    label: 'General',
    icon: Settings,
    description: 'Organization, timezone, currency',
  },
  {
    id: 'users',
    label: 'Users & Roles',
    icon: Users,
    description: 'Team members, invites, permissions',
  },
  {
    id: 'properties',
    label: 'Properties',
    icon: Building2,
    description: 'Property groups and access',
  },
  {
    id: 'alerts',
    label: 'Alerts',
    icon: Bell,
    description: 'Threshold configuration',
  },
  {
    id: 'integrations',
    label: 'Integrations',
    icon: Plug,
    description: 'Connected services',
  },
];

// ── Section panels ─────────────────────────────────────────────────────────────

function SectionPanel({ sectionId }: { sectionId: SectionId }) {
  switch (sectionId) {
    case 'general':
      return <GeneralSettings />;
    case 'users':
      return <UsersSettings />;
    case 'properties':
      return <PropertiesSettings />;
    case 'alerts':
      return <AlertsSettings />;
    case 'integrations':
      return <IntegrationsSettings />;
  }
}

// ── Page ───────────────────────────────────────────────────────────────────────

export default function SettingsPage() {
  const [activeSection, setActiveSection] = React.useState<SectionId>('general');

  const activeItem = NAV_ITEMS.find((item) => item.id === activeSection)!;

  return (
    <div className="space-y-6">
      {/* ── Page Header ───────────────────────────────────────────────────────── */}
      <div>
        <h1 className="font-display text-2xl font-semibold text-[var(--foreground)]">
          Settings
        </h1>
        <p className="mt-0.5 text-sm text-[var(--muted-foreground)]">
          Manage your organization, users, alerts, and integrations
        </p>
      </div>

      {/* ── Two-column layout: sub-nav + content panel ────────────────────────── */}
      <div className="flex flex-col gap-6 lg:flex-row lg:gap-8">
        {/* ── Left sub-navigation ─────────────────────────────────────────────── */}
        <nav
          className="flex shrink-0 flex-row gap-1 overflow-x-auto pb-1 lg:w-56 lg:flex-col lg:overflow-visible lg:pb-0"
          aria-label="Settings sections"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSection(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-all',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:ring-offset-1',
                  // Mobile: horizontal compact
                  'whitespace-nowrap lg:w-full',
                  isActive
                    ? 'border-l-2 border-l-[var(--primary)] bg-[var(--accent)] text-[var(--accent-foreground)] font-medium lg:border-l-2'
                    : 'border-l-2 border-l-transparent text-[var(--muted-foreground)] hover:bg-[var(--secondary)] hover:text-[var(--foreground)]'
                )}
              >
                <Icon
                  className={cn(
                    'h-4 w-4 shrink-0',
                    isActive ? 'text-[var(--primary)]' : 'text-[var(--muted-foreground)]'
                  )}
                  aria-hidden="true"
                />
                <span className="hidden lg:block">{item.label}</span>
                {/* Mobile: show label inline */}
                <span className="lg:hidden">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* ── Right content panel ──────────────────────────────────────────────── */}
        <div className="flex-1 min-w-0">
          {/* Section breadcrumb */}
          <div className="mb-5 pb-4 border-b border-[var(--border)]">
            <div className="flex items-center gap-2">
              <activeItem.icon className="h-4 w-4 text-[var(--primary)]" aria-hidden="true" />
              <h2 className="text-base font-semibold text-[var(--foreground)]">
                {activeItem.label}
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
              {activeItem.description}
            </p>
          </div>

          {/* Animated section switcher */}
          <div key={activeSection}>
            <SectionPanel sectionId={activeSection} />
          </div>
        </div>
      </div>
    </div>
  );
}
