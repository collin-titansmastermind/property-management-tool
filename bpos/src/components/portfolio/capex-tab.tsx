'use client';

import * as React from 'react';
import { Hammer, CheckCircle2, Clock, Circle, Building } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { generateCapExProject, type CapExItemStatus } from '@/lib/seed-data';

// ── Types ─────────────────────────────────────────────────────────────────────

interface CapExTabProps {
  propertyId: number;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function fmtCurrency(n: number): string {
  const abs = Math.abs(n);
  if (abs >= 1_000_000) return `$${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `$${(abs / 1_000).toFixed(0)}K`;
  return `$${abs.toLocaleString()}`;
}

function formatDate(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: '2-digit',
  });
}

const STATUS_CONFIG: Record<
  CapExItemStatus,
  { label: string; icon: React.ElementType; color: string; variant: 'success' | 'info' | 'outline' }
> = {
  complete: { label: 'Complete', icon: CheckCircle2, color: 'text-[#22c97a]', variant: 'success' },
  in_progress: { label: 'In Progress', icon: Clock, color: 'text-[#3d7fff]', variant: 'info' },
  planned: { label: 'Planned', icon: Circle, color: 'text-[var(--muted-foreground)]', variant: 'outline' },
};

// ── Progress bar ──────────────────────────────────────────────────────────────

function ProgressBar({ value, total, color = 'bg-[var(--primary)]' }: { value: number; total: number; color?: string }) {
  const pct = total > 0 ? Math.min(100, (value / total) * 100) : 0;
  return (
    <div className="h-1.5 w-full rounded-full bg-[var(--muted)]">
      <div
        className={cn('h-1.5 rounded-full transition-all duration-500', color)}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export function CapExTab({ propertyId }: CapExTabProps) {
  const project = React.useMemo(() => generateCapExProject(propertyId), [propertyId]);

  const spentPct = project.totalBudget > 0
    ? (project.totalSpent / project.totalBudget) * 100
    : 0;

  const overBudget = project.totalSpent > project.totalBudget;

  return (
    <div className="space-y-6">
      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-[var(--muted-foreground)] mb-2">
              Total Budget
            </p>
            <p className="font-mono text-2xl font-semibold text-[var(--foreground)] tabular-nums">
              {fmtCurrency(project.totalBudget)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-[var(--muted-foreground)] mb-2">
              Total Spent
            </p>
            <p
              className={cn(
                'font-mono text-2xl font-semibold tabular-nums',
                overBudget ? 'text-[#e8504a]' : 'text-[var(--foreground)]'
              )}
            >
              {fmtCurrency(project.totalSpent)}
            </p>
            <p className="text-xs text-[var(--muted-foreground)] mt-1">
              {spentPct.toFixed(0)}% of budget
            </p>
            <ProgressBar
              value={project.totalSpent}
              total={project.totalBudget}
              color={overBudget ? 'bg-[#e8504a]' : 'bg-[var(--primary)]'}
            />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-[var(--muted-foreground)] mb-2">
              Completion
            </p>
            <p className="font-mono text-2xl font-semibold text-[var(--foreground)] tabular-nums">
              {project.percentComplete}%
            </p>
            <p className="text-xs text-[var(--muted-foreground)] mt-1">
              Items complete
            </p>
            <ProgressBar value={project.percentComplete} total={100} color="bg-[#22c97a]" />
          </CardContent>
        </Card>
      </div>

      {/* Unit Turns table */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Hammer className="h-4 w-4 text-[var(--muted-foreground)]" />
            <CardTitle className="text-sm">Unit Turns</CardTitle>
            <span className="ml-auto text-xs text-[var(--muted-foreground)]">
              {project.unitTurns.length} units
            </span>
          </div>
        </CardHeader>
        <CardContent className="p-0 pb-1">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">Unit</TableHead>
                  <TableHead>Scope</TableHead>
                  <TableHead>Vendor</TableHead>
                  <TableHead className="text-right">Budget</TableHead>
                  <TableHead className="text-right">Actual</TableHead>
                  <TableHead className="text-right">Start</TableHead>
                  <TableHead className="text-right">Complete</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {project.unitTurns.map((turn, i) => {
                  const config = STATUS_CONFIG[turn.status];
                  const StatusIcon = config.icon;
                  const isOverBudget = turn.actual > turn.budget && turn.actual > 0;
                  return (
                    <TableRow key={turn.id} className={cn(i % 2 === 1 && 'bg-[var(--muted)]/20')}>
                      <TableCell className="pl-5 font-mono text-sm tabular-nums">
                        #{turn.unitNumber}
                      </TableCell>
                      <TableCell className="text-xs text-[var(--muted-foreground)] max-w-[180px] truncate">
                        {turn.scope}
                      </TableCell>
                      <TableCell className="text-xs text-[var(--muted-foreground)]">
                        {turn.vendor}
                      </TableCell>
                      <TableCell className="text-right tabular-nums font-mono text-sm">
                        {fmtCurrency(turn.budget)}
                      </TableCell>
                      <TableCell
                        className={cn(
                          'text-right tabular-nums font-mono text-sm',
                          isOverBudget ? 'text-[#e8504a]' : turn.actual > 0 ? 'text-[var(--foreground)]' : 'text-[var(--muted-foreground)]'
                        )}
                      >
                        {turn.actual > 0 ? fmtCurrency(turn.actual) : '—'}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs text-[var(--muted-foreground)] tabular-nums">
                        {formatDate(turn.startDate)}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs text-[var(--muted-foreground)] tabular-nums">
                        {formatDate(turn.completeDate)}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          <StatusIcon className={cn('h-3.5 w-3.5 shrink-0', config.color)} />
                          <Badge variant={config.variant} className="text-[10px] px-1.5 py-0">
                            {config.label}
                          </Badge>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Exterior items */}
      {project.exteriorItems.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <Building className="h-4 w-4 text-[var(--muted-foreground)]" />
              <CardTitle className="text-sm">Exterior &amp; Common Areas</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-0 pb-1">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="pl-5">Category</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Vendor</TableHead>
                    <TableHead className="text-right">Budget</TableHead>
                    <TableHead className="text-right">Actual</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {project.exteriorItems.map((item, i) => {
                    const config = STATUS_CONFIG[item.status];
                    const StatusIcon = config.icon;
                    const isOverBudget = item.actual > item.budget && item.actual > 0;
                    return (
                      <TableRow key={item.id} className={cn(i % 2 === 1 && 'bg-[var(--muted)]/20')}>
                        <TableCell className="pl-5 text-sm font-medium text-[var(--foreground)]">
                          {item.category}
                        </TableCell>
                        <TableCell className="text-xs text-[var(--muted-foreground)] max-w-[200px] truncate">
                          {item.description}
                        </TableCell>
                        <TableCell className="text-xs text-[var(--muted-foreground)]">
                          {item.vendor}
                        </TableCell>
                        <TableCell className="text-right tabular-nums font-mono text-sm">
                          {fmtCurrency(item.budget)}
                        </TableCell>
                        <TableCell
                          className={cn(
                            'text-right tabular-nums font-mono text-sm',
                            isOverBudget ? 'text-[#e8504a]' : item.actual > 0 ? 'text-[var(--foreground)]' : 'text-[var(--muted-foreground)]'
                          )}
                        >
                          {item.actual > 0 ? fmtCurrency(item.actual) : '—'}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1.5">
                            <StatusIcon className={cn('h-3.5 w-3.5 shrink-0', config.color)} />
                            <Badge variant={config.variant} className="text-[10px] px-1.5 py-0">
                              {config.label}
                            </Badge>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Sign-offs */}
      {project.signOffs.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Sign-Offs</CardTitle>
          </CardHeader>
          <CardContent className="pb-5">
            <div className="space-y-2">
              {project.signOffs.map((so) => (
                <div
                  key={so.id}
                  className="flex items-center justify-between gap-3 rounded-lg bg-[#22c97a]/8 border border-[#22c97a]/20 px-3 py-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CheckCircle2 className="h-4 w-4 text-[#22c97a] shrink-0" />
                    <div>
                      <p className="text-xs font-medium text-[var(--foreground)]">
                        {so.department}
                      </p>
                      <p className="text-[10px] text-[var(--muted-foreground)]">
                        {so.signerName}
                        {so.notes && ` · ${so.notes}`}
                      </p>
                    </div>
                  </div>
                  <p className="text-[10px] text-[var(--muted-foreground)] font-mono tabular-nums shrink-0">
                    {formatDate(so.signedAt)}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
