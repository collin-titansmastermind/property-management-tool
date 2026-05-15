'use client';

import * as React from 'react';
import { RefreshCw, ExternalLink, CheckCircle2, Circle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

// ── Types ──────────────────────────────────────────────────────────────────────

type IntegrationStatus = 'connected' | 'disconnected';

interface Integration {
  id: string;
  name: string;
  description: string;
  category: string;
  status: IntegrationStatus;
  lastSync: string | null;
  logoChar: string; // First letter(s) for the avatar
  logoColor: string;
}

// ── Static data ────────────────────────────────────────────────────────────────

const INITIAL_INTEGRATIONS: Integration[] = [
  {
    id: 'buildium',
    name: 'Buildium',
    description: 'Sync property management data including leases, maintenance, and tenant information.',
    category: 'Property Management',
    status: 'connected',
    lastSync: '2026-05-16T08:00:00Z',
    logoChar: 'B',
    logoColor: '#6366f1',
  },
  {
    id: 'quickbooks',
    name: 'QuickBooks',
    description: 'Import chart of accounts, expenses, and financial statements automatically.',
    category: 'Accounting',
    status: 'connected',
    lastSync: '2026-05-15T22:30:00Z',
    logoChar: 'QB',
    logoColor: '#22c55e',
  },
  {
    id: 'stripe',
    name: 'Stripe',
    description: 'Process rent payments and track payment history directly from the dashboard.',
    category: 'Payments',
    status: 'disconnected',
    lastSync: null,
    logoChar: 'S',
    logoColor: '#635bff',
  },
  {
    id: 'gmail',
    name: 'Gmail',
    description: 'Send automated email notifications for lease renewals, delinquency alerts, and reports.',
    category: 'Email',
    status: 'disconnected',
    lastSync: null,
    logoChar: 'G',
    logoColor: '#ea4335',
  },
];

// ── Helpers ────────────────────────────────────────────────────────────────────

function formatLastSync(iso: string | null): string {
  if (!iso) return 'Never synced';
  const d = new Date(iso);
  return `Last sync ${d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })}`;
}

// ── Integration Card ───────────────────────────────────────────────────────────

interface IntegrationCardProps {
  integration: Integration;
  onConnect: (id: string) => void;
  onDisconnect: (id: string) => void;
  onSync: (id: string) => void;
  isSyncing: boolean;
}

function IntegrationCard({
  integration,
  onConnect,
  onDisconnect,
  onSync,
  isSyncing,
}: IntegrationCardProps) {
  const isConnected = integration.status === 'connected';

  return (
    <Card
      className={cn(
        'transition-colors',
        isConnected && 'border-[#22c97a]/20'
      )}
    >
      <CardContent className="p-5">
        <div className="flex items-start gap-4">
          {/* Logo avatar */}
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-bold text-white text-sm"
            style={{ backgroundColor: integration.logoColor + '20', color: integration.logoColor }}
            aria-hidden="true"
          >
            {integration.logoChar}
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-semibold text-[var(--foreground)]">
                {integration.name}
              </h3>
              <Badge
                variant="secondary"
                className="text-[10px] px-1.5 py-0"
              >
                {integration.category}
              </Badge>
              {/* Status indicator */}
              <span className="flex items-center gap-1 ml-auto shrink-0">
                {isConnected ? (
                  <>
                    <span className="h-2 w-2 rounded-full bg-[#22c97a] animate-pulse" aria-hidden="true" />
                    <span className="text-xs font-medium text-[#22c97a]">Connected</span>
                  </>
                ) : (
                  <>
                    <span className="h-2 w-2 rounded-full bg-[var(--muted-foreground)]" aria-hidden="true" />
                    <span className="text-xs text-[var(--muted-foreground)]">Disconnected</span>
                  </>
                )}
              </span>
            </div>

            <p className="mt-1 text-xs text-[var(--muted-foreground)] leading-relaxed">
              {integration.description}
            </p>

            <div className="mt-3 flex items-center gap-2 flex-wrap">
              {isConnected ? (
                <>
                  {/* Last sync */}
                  <span className="text-xs text-[var(--muted-foreground)] tabular-nums">
                    {formatLastSync(integration.lastSync)}
                  </span>

                  {/* Sync now button */}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 gap-1.5 text-xs text-[var(--muted-foreground)] hover:text-[var(--foreground)] ml-auto"
                    onClick={() => onSync(integration.id)}
                    disabled={isSyncing}
                  >
                    <RefreshCw className={cn('h-3.5 w-3.5', isSyncing && 'animate-spin')} />
                    {isSyncing ? 'Syncing…' : 'Sync now'}
                  </Button>

                  {/* Disconnect */}
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 text-xs text-[#e8504a] border-[#e8504a]/30 hover:bg-[#e8504a]/10 hover:text-[#e8504a]"
                    onClick={() => onDisconnect(integration.id)}
                  >
                    Disconnect
                  </Button>
                </>
              ) : (
                <Button
                  size="sm"
                  className="h-7 gap-1.5 text-xs ml-auto"
                  onClick={() => onConnect(integration.id)}
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Connect
                </Button>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────

export function IntegrationsSettings() {
  const [integrations, setIntegrations] = React.useState<Integration[]>(INITIAL_INTEGRATIONS);
  const [syncingId, setSyncingId] = React.useState<string | null>(null);

  function handleConnect(id: string) {
    // Simulate an OAuth popup / connect flow
    setTimeout(() => {
      setIntegrations((prev) =>
        prev.map((i) =>
          i.id === id
            ? { ...i, status: 'connected', lastSync: new Date().toISOString() }
            : i
        )
      );
    }, 800);
  }

  function handleDisconnect(id: string) {
    setIntegrations((prev) =>
      prev.map((i) =>
        i.id === id ? { ...i, status: 'disconnected', lastSync: null } : i
      )
    );
  }

  function handleSync(id: string) {
    setSyncingId(id);
    setTimeout(() => {
      setIntegrations((prev) =>
        prev.map((i) =>
          i.id === id ? { ...i, lastSync: new Date().toISOString() } : i
        )
      );
      setSyncingId(null);
    }, 1500);
  }

  const connectedCount = integrations.filter((i) => i.status === 'connected').length;

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-[var(--foreground)]">
            Integrations
          </h2>
          <p className="text-sm text-[var(--muted-foreground)] mt-0.5">
            {connectedCount} of {integrations.length} services connected
          </p>
        </div>
      </div>

      {/* Connected services */}
      {connectedCount > 0 && (
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
            Connected
          </p>
          {integrations
            .filter((i) => i.status === 'connected')
            .map((integration) => (
              <IntegrationCard
                key={integration.id}
                integration={integration}
                onConnect={handleConnect}
                onDisconnect={handleDisconnect}
                onSync={handleSync}
                isSyncing={syncingId === integration.id}
              />
            ))}
        </div>
      )}

      {/* Available services */}
      {integrations.some((i) => i.status === 'disconnected') && (
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
            Available
          </p>
          {integrations
            .filter((i) => i.status === 'disconnected')
            .map((integration) => (
              <IntegrationCard
                key={integration.id}
                integration={integration}
                onConnect={handleConnect}
                onDisconnect={handleDisconnect}
                onSync={handleSync}
                isSyncing={syncingId === integration.id}
              />
            ))}
        </div>
      )}
    </div>
  );
}
