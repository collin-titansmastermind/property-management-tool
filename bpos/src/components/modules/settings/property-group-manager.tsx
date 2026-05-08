'use client';

import * as React from 'react';
import { Plus, MoreHorizontal, Pencil, Trash2, Building2, X, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';
import type { PropertyGroup, Property } from '@/lib/seed-data';

// ── Types ─────────────────────────────────────────────────────────────────────

interface GroupFormValues {
  name: string;
  description: string;
  propertyIds: number[];
}

interface GroupFormErrors {
  name?: string;
}

// ── Property multi-select (inline, compact) ───────────────────────────────────

interface CompactPropertySelectProps {
  properties: Property[];
  selected: number[];
  onChange: (ids: number[]) => void;
}

function CompactPropertySelect({
  properties,
  selected,
  onChange,
}: CompactPropertySelectProps) {
  function toggle(id: number) {
    onChange(
      selected.includes(id)
        ? selected.filter((x) => x !== id)
        : [...selected, id]
    );
  }

  return (
    <div className="space-y-1.5">
      <div className="max-h-[180px] overflow-y-auto rounded-md border border-[var(--border)] bg-[var(--input)]">
        {properties.map((prop) => {
          const isSelected = selected.includes(prop.id);
          return (
            <button
              key={prop.id}
              type="button"
              onClick={() => toggle(prop.id)}
              className={cn(
                'flex w-full items-center gap-3 px-3 py-2 text-left text-sm transition-colors',
                'hover:bg-[var(--secondary)]',
                isSelected && 'bg-[#3d7fff]/8'
              )}
            >
              <div
                className={cn(
                  'flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors',
                  isSelected
                    ? 'border-[#3d7fff] bg-[#3d7fff]'
                    : 'border-[var(--border)] bg-transparent'
                )}
              >
                {isSelected && <Check className="h-3 w-3 text-white" />}
              </div>
              <span className="truncate text-[#e8eaed]">{prop.name}</span>
              <span className="ml-auto shrink-0 text-[10px] text-[#8c939e]">
                {prop.city}, {prop.state}
              </span>
            </button>
          );
        })}
      </div>
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {selected.map((id) => {
            const prop = properties.find((p) => p.id === id);
            if (!prop) return null;
            return (
              <Badge
                key={id}
                variant="secondary"
                className="gap-1 text-[10px] pr-1"
              >
                {prop.name}
                <button
                  type="button"
                  onClick={() => toggle(id)}
                  className="ml-0.5 rounded-full hover:bg-white/10 p-0.5"
                  aria-label={`Remove ${prop.name}`}
                >
                  <X className="h-2.5 w-2.5" />
                </button>
              </Badge>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── Add/Edit dialog ───────────────────────────────────────────────────────────

const EMPTY_GROUP_FORM: GroupFormValues = {
  name: '',
  description: '',
  propertyIds: [],
};

interface GroupDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editGroup?: PropertyGroup | null;
  properties: Property[];
  onSubmit: (values: GroupFormValues) => void;
}

function GroupDialog({
  open,
  onOpenChange,
  editGroup,
  properties,
  onSubmit,
}: GroupDialogProps) {
  const isEdit = Boolean(editGroup);
  const [form, setForm] = React.useState<GroupFormValues>(EMPTY_GROUP_FORM);
  const [errors, setErrors] = React.useState<GroupFormErrors>({});
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  React.useEffect(() => {
    if (open) {
      setForm(
        editGroup
          ? {
              name: editGroup.name,
              description: editGroup.description,
              propertyIds: editGroup.propertyIds,
            }
          : EMPTY_GROUP_FORM
      );
      setErrors({});
    }
  }, [open, editGroup]);

  function setField<K extends keyof GroupFormValues>(key: K, value: GroupFormValues[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (key in errors) {
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) {
      setErrors({ name: 'Group name is required' });
      return;
    }
    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      onSubmit(form);
      onOpenChange(false);
    }, 350);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit Group' : 'Add Property Group'}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="space-y-4 mt-1">
          <div className="space-y-1.5">
            <Label htmlFor="groupName">Group Name</Label>
            <Input
              id="groupName"
              value={form.name}
              onChange={(e) => setField('name', e.target.value)}
              placeholder="e.g. Texas Market"
              aria-invalid={Boolean(errors.name)}
            />
            {errors.name && (
              <p className="text-xs text-[#e8504a]">{errors.name}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="groupDescription">
              Description{' '}
              <span className="text-[#8c939e] font-normal">(optional)</span>
            </Label>
            <Input
              id="groupDescription"
              value={form.description}
              onChange={(e) => setField('description', e.target.value)}
              placeholder="Brief description of this group"
            />
          </div>

          <div className="space-y-1.5">
            <Label>Properties</Label>
            <CompactPropertySelect
              properties={properties}
              selected={form.propertyIds}
              onChange={(ids) => setField('propertyIds', ids)}
            />
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <span className="flex items-center gap-2">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  Saving…
                </span>
              ) : isEdit ? (
                'Save Changes'
              ) : (
                'Add Group'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ── Props ─────────────────────────────────────────────────────────────────────

interface PropertyGroupManagerProps {
  groups: PropertyGroup[];
  properties: Property[];
}

// ── Main component ────────────────────────────────────────────────────────────

export function PropertyGroupManager({ groups: initialGroups, properties }: PropertyGroupManagerProps) {
  const [groups, setGroups] = React.useState<PropertyGroup[]>(initialGroups);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editGroup, setEditGroup] = React.useState<PropertyGroup | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<PropertyGroup | null>(null);

  function handleOpenAdd() {
    setEditGroup(null);
    setDialogOpen(true);
  }

  function handleOpenEdit(group: PropertyGroup) {
    setEditGroup(group);
    setDialogOpen(true);
  }

  function handleSubmit(values: GroupFormValues) {
    if (editGroup) {
      setGroups((prev) =>
        prev.map((g) =>
          g.id === editGroup.id
            ? { ...g, ...values }
            : g
        )
      );
    } else {
      const newId = Math.max(0, ...groups.map((g) => g.id)) + 1;
      setGroups((prev) => [
        ...prev,
        { id: newId, ...values },
      ]);
    }
  }

  function handleDelete() {
    if (!deleteTarget) return;
    setGroups((prev) => prev.filter((g) => g.id !== deleteTarget.id));
    setDeleteTarget(null);
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-[#8c939e]">
            {groups.length} group{groups.length !== 1 ? 's' : ''} across {properties.length} properties
          </p>
        </div>
        <Button onClick={handleOpenAdd} size="sm" className="gap-2">
          <Plus className="h-4 w-4" />
          Add Group
        </Button>
      </div>

      {/* Table */}
      <div className="rounded-lg border border-[var(--border)] overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Group Name</TableHead>
              <TableHead>Description</TableHead>
              <TableHead className="text-center">Properties</TableHead>
              <TableHead className="w-16" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {groups.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={4}
                  className="h-24 text-center text-[var(--muted-foreground)]"
                >
                  No property groups yet. Add your first group.
                </TableCell>
              </TableRow>
            ) : (
              groups.map((group) => (
                <TableRow key={group.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#3d7fff]/15">
                        <Building2 className="h-3.5 w-3.5 text-[#3d7fff]" />
                      </div>
                      <span className="text-sm font-medium text-[#e8eaed]">
                        {group.name}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="text-sm text-[#8c939e] line-clamp-1">
                      {group.description || '—'}
                    </span>
                  </TableCell>
                  <TableCell className="text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      <span className="tabular-nums text-sm font-medium text-[#e8eaed]">
                        {group.propertyIds.length}
                      </span>
                      {group.propertyIds.length > 0 && (
                        <div className="flex -space-x-1">
                          {group.propertyIds.slice(0, 3).map((pid) => {
                            const prop = properties.find((p) => p.id === pid);
                            if (!prop) return null;
                            return (
                              <div
                                key={pid}
                                title={prop.name}
                                className="flex h-5 w-5 items-center justify-center rounded-full border border-[#13161b] bg-[#1a1e25] text-[9px] font-semibold text-[#8c939e]"
                              >
                                {prop.name.charAt(0)}
                              </div>
                            );
                          })}
                          {group.propertyIds.length > 3 && (
                            <div className="flex h-5 w-5 items-center justify-center rounded-full border border-[#13161b] bg-[#1a1e25] text-[9px] font-semibold text-[#8c939e]">
                              +{group.propertyIds.length - 3}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-[#8c939e] hover:text-[#e8eaed]"
                          aria-label={`Actions for ${group.name}`}
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-36">
                        <DropdownMenuItem
                          onClick={() => handleOpenEdit(group)}
                          className="gap-2 cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => setDeleteTarget(group)}
                          className="gap-2 cursor-pointer text-[#e8504a] focus:text-[#e8504a]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Add/Edit dialog */}
      <GroupDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editGroup={editGroup}
        properties={properties}
        onSubmit={handleSubmit}
      />

      {/* Delete confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => { if (!open) setDeleteTarget(null); }}
        title="Delete Property Group"
        description={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.name}"? This action cannot be undone. Properties will not be affected.`
            : ''
        }
        confirmLabel="Delete Group"
        variant="destructive"
        onConfirm={handleDelete}
      />
    </div>
  );
}
