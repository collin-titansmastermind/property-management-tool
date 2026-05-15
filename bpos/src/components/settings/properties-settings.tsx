'use client';

import * as React from 'react';
import { PropertyGroupManager } from '@/components/modules/settings/property-group-manager';
import {
  generateProperties,
  generatePropertyGroups,
} from '@/lib/seed-data';

export function PropertiesSettings() {
  const properties = React.useMemo(() => generateProperties(), []);
  const groups = React.useMemo(() => generatePropertyGroups(), []);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-base font-semibold text-[var(--foreground)]">
          Property Groups
        </h2>
        <p className="text-sm text-[var(--muted-foreground)] mt-0.5">
          Organize properties into groups for reporting, filtering, and user access control.
        </p>
      </div>

      <PropertyGroupManager groups={groups} properties={properties} />
    </div>
  );
}
