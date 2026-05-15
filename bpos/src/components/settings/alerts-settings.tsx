'use client';

import * as React from 'react';
import { ThresholdForm } from '@/components/modules/settings/threshold-form';
import { generateAlertThresholds } from '@/lib/seed-data';

export function AlertsSettings() {
  const thresholds = React.useMemo(() => generateAlertThresholds(), []);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-base font-semibold text-[var(--foreground)]">
          Alert Thresholds
        </h2>
        <p className="text-sm text-[var(--muted-foreground)] mt-0.5">
          Configure when the system surfaces warnings and alerts across your portfolio.
        </p>
      </div>

      <ThresholdForm initialValues={thresholds} />
    </div>
  );
}
