'use client';

import * as React from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ChevronLeft } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PropertyHeader } from '@/components/portfolio/property-header';
import { OverviewTab } from '@/components/portfolio/overview-tab';
import { FinancialsTab } from '@/components/portfolio/financials-tab';
import { PlanTab } from '@/components/portfolio/plan-tab';
import { CapExTab } from '@/components/portfolio/capex-tab';
import {
  generateProperties,
  generateFinancialSnapshots,
  generateOccupancySnapshots,
  generateAlerts,
} from '@/lib/seed-data';
import type { PropertyStatus } from '@/components/portfolio/property-card';
import { derivePropertyStatus } from '@/lib/format';

// ── Tab animation wrapper ────────────────────────────────────────────────────

function TabPane({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function PropertyDetailPage() {
  const params = useParams();
  const router = useRouter();
  const propertyId = Number(params.propertyId);

  const [activeTab, setActiveTab] = React.useState('overview');

  const properties = React.useMemo(() => generateProperties(), []);
  const property = React.useMemo(
    () => properties.find((p) => p.id === propertyId) ?? properties[0],
    [properties, propertyId]
  );

  const snapshots = React.useMemo(
    () => generateFinancialSnapshots(property.id, 12),
    [property.id]
  );

  const occSnaps = React.useMemo(
    () => generateOccupancySnapshots(property.id, 12),
    [property.id]
  );

  const allAlerts = React.useMemo(() => generateAlerts(), []);

  const latest = snapshots[snapshots.length - 1];
  const latestOcc = occSnaps[occSnaps.length - 1];

  const monthlyNoi = latest?.noi ?? 0;
  const occupancyPct = latestOcc?.occupancyRate ?? 0;

  const propertyAlerts = allAlerts.filter((a) => a.propertyId === property.id);
  const hasHighAlert = propertyAlerts.some((a) => a.severity === 'HIGH');
  const status = derivePropertyStatus(occupancyPct, hasHighAlert);

  return (
    <div className="flex-1 overflow-auto">
      <div className="max-w-5xl mx-auto px-6 py-6 space-y-6">
        {/* Back navigation */}
        <button
          onClick={() => router.push('/dashboard/tracking')}
          className="flex items-center gap-1 text-xs text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Portfolio
        </button>

        {/* Persistent property header */}
        <PropertyHeader
          property={property}
          occupancyPct={occupancyPct}
          monthlyNoi={monthlyNoi}
          status={status}
        />

        {/* Divider */}
        <div className="border-t border-[var(--border)]" />

        {/* Tab navigation */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="w-full justify-start gap-1 bg-transparent p-0 h-auto border-b border-[var(--border)] rounded-none">
            {[
              { value: 'overview', label: 'Overview' },
              { value: 'financials', label: 'Financials' },
              { value: 'business-plan', label: 'Business Plan' },
              { value: 'capex', label: 'CapEx' },
            ].map((tab) => (
              <TabsTrigger
                key={tab.value}
                value={tab.value}
                className={cn(
                  'rounded-none border-b-2 border-transparent px-4 py-2.5 text-sm font-medium',
                  'data-[state=active]:border-[var(--primary)] data-[state=active]:bg-transparent',
                  'data-[state=active]:text-[var(--foreground)] data-[state=active]:shadow-none',
                  'hover:text-[var(--foreground)] hover:bg-transparent',
                  '-mb-px'
                )}
              >
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="overview">
            <AnimatePresence mode="wait">
              {activeTab === 'overview' && (
                <TabPane key="overview">
                  <OverviewTab propertyId={property.id} />
                </TabPane>
              )}
            </AnimatePresence>
          </TabsContent>

          <TabsContent value="financials">
            <AnimatePresence mode="wait">
              {activeTab === 'financials' && (
                <TabPane key="financials">
                  <FinancialsTab propertyId={property.id} />
                </TabPane>
              )}
            </AnimatePresence>
          </TabsContent>

          <TabsContent value="business-plan">
            <AnimatePresence mode="wait">
              {activeTab === 'business-plan' && (
                <TabPane key="business-plan">
                  <PlanTab propertyId={property.id} />
                </TabPane>
              )}
            </AnimatePresence>
          </TabsContent>

          <TabsContent value="capex">
            <AnimatePresence mode="wait">
              {activeTab === 'capex' && (
                <TabPane key="capex">
                  <CapExTab propertyId={property.id} />
                </TabPane>
              )}
            </AnimatePresence>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
