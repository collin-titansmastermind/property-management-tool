'use client';

import * as React from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  ChevronLeft,
  Search,
  Plus,
  DollarSign,
  TrendingDown,
  CheckCircle2,
  Layers,
  Pencil,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { KpiCard } from '@/components/shared/kpi-card';
import { DataTable, type ColumnDef } from '@/components/shared/data-table';
import { StatusBadge } from '@/components/shared/status-badge';
import { UnitTurnForm, type UnitTurnFormValues } from '@/components/modules/capex/unit-turn-form';
import { ExteriorItemForm, type ExteriorItemFormValues } from '@/components/modules/capex/exterior-item-form';
import { PhotoGallery, generateDemoPhotos } from '@/components/modules/capex/photo-gallery';
import { SignoffList } from '@/components/modules/capex/signoff-list';
import {
  generateCapExProperties,
  generateCapExProject,
  type CapExPropertyRow,
  type CapExProject,
  type UnitTurn,
  type ExteriorItem,
  type CapExSignOff,
  type CapExItemStatus,
} from '@/lib/seed-data';

// ── Helpers ─────────────────────────────────────────────────────────────────

function fmtCurrency(n: number): string {
  const abs = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${sign}$${(abs / 1_000).toFixed(0)}K`;
  return `${sign}$${abs.toLocaleString()}`;
}

function progressColor(pct: number): string {
  if (pct >= 80) return 'text-[#22c97a]';
  if (pct >= 40) return 'text-[#f5a623]';
  return 'text-[#3d7fff]';
}

const STATUS_LABEL_MAP: Record<CapExItemStatus, string> = {
  planned: 'PENDING',
  in_progress: 'IN_PROGRESS',
  complete: 'COMPLETE',
};

// ── Column defs ──────────────────────────────────────────────────────────────

const UNIT_TURN_COLUMNS: ColumnDef<UnitTurn>[] = [
  {
    key: 'unitNumber',
    label: 'Unit #',
    sortable: true,
    render: (v) => (
      <span className="font-mono text-sm font-semibold">{v as string}</span>
    ),
  },
  {
    key: 'scope',
    label: 'Scope',
    render: (v) => (
      <span className="text-sm text-[var(--muted-foreground)] truncate max-w-[200px] block">{v as string}</span>
    ),
  },
  {
    key: 'budget',
    label: 'Budget',
    sortable: true,
    className: 'text-right',
    render: (v) => <span className="tabular-nums font-mono text-sm">{fmtCurrency(v as number)}</span>,
  },
  {
    key: 'actual',
    label: 'Actual',
    sortable: true,
    className: 'text-right',
    render: (v) => <span className="tabular-nums font-mono text-sm">{fmtCurrency(v as number)}</span>,
  },
  {
    key: 'status',
    label: 'Status',
    render: (v) => <StatusBadge status={STATUS_LABEL_MAP[v as CapExItemStatus] ?? 'PENDING'} />,
  },
  {
    key: 'startDate',
    label: 'Start Date',
    render: (v) => (
      <span className="text-sm text-[var(--muted-foreground)]">
        {v ? (v as string) : '—'}
      </span>
    ),
  },
  {
    key: 'completeDate',
    label: 'Complete Date',
    render: (v) => (
      <span className="text-sm text-[var(--muted-foreground)]">
        {v ? (v as string) : '—'}
      </span>
    ),
  },
  {
    key: 'vendor',
    label: 'Vendor',
    render: (v) => <span className="text-sm text-[var(--muted-foreground)]">{v as string}</span>,
  },
];

const EXTERIOR_COLUMNS: ColumnDef<ExteriorItem>[] = [
  {
    key: 'category',
    label: 'Category',
    sortable: true,
    render: (v) => <span className="text-sm font-medium">{v as string}</span>,
  },
  {
    key: 'description',
    label: 'Description',
    render: (v) => (
      <span className="text-sm text-[var(--muted-foreground)] truncate max-w-[220px] block">{v as string}</span>
    ),
  },
  {
    key: 'budget',
    label: 'Budget',
    sortable: true,
    className: 'text-right',
    render: (v) => <span className="tabular-nums font-mono text-sm">{fmtCurrency(v as number)}</span>,
  },
  {
    key: 'actual',
    label: 'Actual',
    sortable: true,
    className: 'text-right',
    render: (v) => <span className="tabular-nums font-mono text-sm">{fmtCurrency(v as number)}</span>,
  },
  {
    key: 'vendor',
    label: 'Vendor',
    render: (v) => <span className="text-sm text-[var(--muted-foreground)]">{v as string}</span>,
  },
  {
    key: 'status',
    label: 'Status',
    render: (v) => <StatusBadge status={STATUS_LABEL_MAP[v as CapExItemStatus] ?? 'PENDING'} />,
  },
];

// ── Sidebar item ─────────────────────────────────────────────────────────────

interface PropertyItemProps {
  row: CapExPropertyRow;
  isSelected: boolean;
  onClick: () => void;
}

function PropertyItem({ row, isSelected, onClick }: PropertyItemProps) {
  const spentPct = row.totalBudget > 0 ? Math.round((row.totalSpent / row.totalBudget) * 100) : 0;
  return (
    <button
      onClick={onClick}
      className={cn(
        'w-full text-left px-3 py-3 rounded-lg transition-colors border',
        isSelected
          ? 'bg-[var(--primary)]/10 border-[var(--primary)]/30'
          : 'hover:bg-[var(--muted)]/50 border-transparent hover:border-[var(--border)]'
      )}
    >
      <div className="flex items-start justify-between gap-2 mb-1.5">
        <p className="text-xs font-semibold text-[var(--foreground)] leading-tight truncate flex-1">
          {row.propertyName}
        </p>
        <span className={cn('text-[10px] font-mono tabular-nums font-semibold shrink-0', progressColor(row.percentComplete))}>
          {row.percentComplete}%
        </span>
      </div>
      <Progress value={spentPct} className="h-1.5 mb-1" />
      <div className="flex justify-between text-[10px] text-[var(--muted-foreground)]">
        <span className="tabular-nums">{fmtCurrency(row.totalSpent)} spent</span>
        <span className="tabular-nums">{fmtCurrency(row.totalBudget)}</span>
      </div>
    </button>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function CapExDetailPage() {
  const params = useParams();
  const router = useRouter();
  const propertyId = Number(params.propertyId);

  const [allRows] = React.useState<CapExPropertyRow[]>(() => generateCapExProperties());
  const [search, setSearch] = React.useState('');
  const [project, setProject] = React.useState<CapExProject>(() => generateCapExProject(propertyId));
  const [photos] = React.useState(() => generateDemoPhotos(propertyId));

  const [unitTurnDialogOpen, setUnitTurnDialogOpen] = React.useState(false);
  const [exteriorDialogOpen, setExteriorDialogOpen] = React.useState(false);

  React.useEffect(() => {
    setProject(generateCapExProject(propertyId));
  }, [propertyId]);

  const filteredRows = allRows.filter((r) =>
    r.propertyName.toLowerCase().includes(search.toLowerCase())
  );

  // KPIs
  const remaining = project.totalBudget - project.totalSpent;
  const spentPct = project.totalBudget > 0
    ? Math.round((project.totalSpent / project.totalBudget) * 100)
    : 0;

  // Add new unit turn
  function handleAddUnitTurn(values: UnitTurnFormValues) {
    const newTurn: UnitTurn = {
      id: `ut_new_${Date.now()}`,
      actual: 0,
      unitNumber: values.unitNumber,
      scope: values.scope,
      budget: values.budget,
      status: values.status,
      startDate: values.startDate,
      completeDate: values.completeDate,
      vendor: values.vendor,
    };
    setProject((prev) => ({
      ...prev,
      unitTurns: [...prev.unitTurns, newTurn],
      totalBudget: prev.totalBudget + values.budget,
    }));
  }

  // Add new exterior item
  function handleAddExteriorItem(values: ExteriorItemFormValues) {
    const newItem: ExteriorItem = {
      id: `ext_new_${Date.now()}`,
      actual: 0,
      category: values.category,
      description: values.description,
      budget: values.budget,
      vendor: values.vendor,
      status: values.status,
    };
    setProject((prev) => ({
      ...prev,
      exteriorItems: [...prev.exteriorItems, newItem],
      totalBudget: prev.totalBudget + values.budget,
    }));
  }

  // Add sign-off
  function handleAddSignoff(values: Omit<CapExSignOff, 'id'>) {
    const newSignoff: CapExSignOff = {
      id: `so_new_${Date.now()}`,
      ...values,
    };
    setProject((prev) => ({
      ...prev,
      signOffs: [...prev.signOffs, newSignoff],
    }));
  }

  return (
    <div className="flex h-[calc(100vh-57px)] overflow-hidden">
      {/* ── Left sidebar ────────────────────────────────────────────────── */}
      <div className="w-[280px] shrink-0 border-r border-[var(--border)] flex flex-col overflow-hidden">
        <div className="px-3 py-3 border-b border-[var(--border)] shrink-0 space-y-2">
          <div>
            <h2 className="text-sm font-semibold text-[var(--foreground)]">CapEx</h2>
            <p className="text-xs text-[var(--muted-foreground)]">{allRows.length} properties</p>
          </div>
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--muted-foreground)] pointer-events-none" />
            <Input
              placeholder="Search..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 h-8 text-xs"
            />
          </div>
        </div>
        <div className="flex-1 overflow-auto p-2 space-y-1">
          {filteredRows.map((row) => (
            <PropertyItem
              key={row.propertyId}
              row={row}
              isSelected={row.propertyId === propertyId}
              onClick={() => router.push(`/dashboard/capex/${row.propertyId}`)}
            />
          ))}
        </div>
      </div>

      {/* ── Main content ────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-auto min-w-0">
        <div className="max-w-5xl mx-auto px-6 py-6 space-y-6">
          {/* Breadcrumb */}
          <button
            onClick={() => router.push('/dashboard/capex')}
            className="flex items-center gap-1 text-xs text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            CapEx
          </button>

          {/* Header */}
          <div className="space-y-3">
            <div>
              <h1 className="font-display text-xl font-semibold text-[var(--foreground)]">
                {project.propertyName}
              </h1>
              <p className="text-sm text-[var(--muted-foreground)] mt-0.5">Capital Expenditure Project</p>
            </div>

            {/* Overall progress */}
            <div className="flex items-center gap-3">
              <Progress value={spentPct} className="flex-1 h-2" />
              <span className={cn('text-sm font-semibold tabular-nums font-mono shrink-0', progressColor(project.percentComplete))}>
                {project.percentComplete}% complete
              </span>
              <span className="text-xs text-[var(--muted-foreground)] shrink-0 tabular-nums">
                {fmtCurrency(project.totalSpent)} / {fmtCurrency(project.totalBudget)}
              </span>
            </div>
          </div>

          {/* KPI row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard title="Total Budget" value={fmtCurrency(project.totalBudget)} icon={DollarSign} />
            <KpiCard
              title="Total Spent"
              value={fmtCurrency(project.totalSpent)}
              icon={DollarSign}
              variant={spentPct > 90 ? 'warning' : 'default'}
            />
            <KpiCard
              title="Remaining"
              value={fmtCurrency(remaining)}
              icon={TrendingDown}
              variant={remaining < 0 ? 'danger' : 'default'}
            />
            <KpiCard
              title="% Complete"
              value={`${project.percentComplete}%`}
              icon={CheckCircle2}
              variant={project.percentComplete >= 80 ? 'success' : project.percentComplete >= 40 ? 'warning' : 'default'}
            />
          </div>

          {/* Tabs */}
          <Tabs defaultValue="unit_turns">
            <TabsList>
              <TabsTrigger value="unit_turns" className="gap-1.5">
                <Layers className="h-3.5 w-3.5" />
                Unit Turns
                <span className="ml-1 text-[10px] text-[var(--muted-foreground)]">({project.unitTurns.length})</span>
              </TabsTrigger>
              <TabsTrigger value="exterior" className="gap-1.5">
                <Pencil className="h-3.5 w-3.5" />
                Exterior
                <span className="ml-1 text-[10px] text-[var(--muted-foreground)]">({project.exteriorItems.length})</span>
              </TabsTrigger>
              <TabsTrigger value="photos">Photos</TabsTrigger>
              <TabsTrigger value="signoffs">Sign-offs</TabsTrigger>
            </TabsList>

            {/* ── Unit Turns ── */}
            <TabsContent value="unit_turns" className="mt-4 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-[var(--foreground)]">
                  {project.unitTurns.length} unit turn{project.unitTurns.length !== 1 ? 's' : ''}
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  className="gap-1.5 h-8 text-xs"
                  onClick={() => setUnitTurnDialogOpen(true)}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Turn
                </Button>
              </div>
              <DataTable
                columns={UNIT_TURN_COLUMNS}
                data={project.unitTurns}
                searchKey="unitNumber"
                pageSize={10}
                emptyMessage="No unit turns yet. Add one to get started."
              />
            </TabsContent>

            {/* ── Exterior ── */}
            <TabsContent value="exterior" className="mt-4 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-[var(--foreground)]">
                  {project.exteriorItems.length} exterior item{project.exteriorItems.length !== 1 ? 's' : ''}
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  className="gap-1.5 h-8 text-xs"
                  onClick={() => setExteriorDialogOpen(true)}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Item
                </Button>
              </div>
              <DataTable
                columns={EXTERIOR_COLUMNS}
                data={project.exteriorItems}
                searchKey="category"
                pageSize={10}
                emptyMessage="No exterior items yet. Add one to get started."
              />
            </TabsContent>

            {/* ── Photos ── */}
            <TabsContent value="photos" className="mt-4">
              <PhotoGallery
                photos={photos}
                onAddPhotos={(files) => console.log('Uploading', files.length, 'photo(s)')}
              />
            </TabsContent>

            {/* ── Sign-offs ── */}
            <TabsContent value="signoffs" className="mt-4">
              <SignoffList
                signOffs={project.signOffs}
                onAdd={handleAddSignoff}
              />
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* ── Dialogs ──────────────────────────────────────────────────────── */}
      <UnitTurnForm
        open={unitTurnDialogOpen}
        onOpenChange={setUnitTurnDialogOpen}
        onSubmit={handleAddUnitTurn}
        mode="add"
      />

      <ExteriorItemForm
        open={exteriorDialogOpen}
        onOpenChange={setExteriorDialogOpen}
        onSubmit={handleAddExteriorItem}
        mode="add"
      />
    </div>
  );
}
