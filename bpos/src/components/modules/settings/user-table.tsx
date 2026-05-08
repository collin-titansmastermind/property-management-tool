'use client';

import * as React from 'react';
import { MoreHorizontal, Pencil, Ban, Trash2 } from 'lucide-react';
import { StatusBadge } from '@/components/shared/status-badge';
import { DataTable, type ColumnDef } from '@/components/shared/data-table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { SettingsUser, UserRole } from '@/lib/seed-data';

// ── Helpers ──────────────────────────────────────────────────────────────────

const ROLE_LABELS: Record<UserRole, string> = {
  SUPER_ADMIN: 'Super Admin',
  ADMIN: 'Admin',
  ANALYST: 'Analyst',
  VIEW_ONLY: 'View Only',
};

const ROLE_BADGE_VARIANT = {
  SUPER_ADMIN: 'purple',
  ADMIN: 'info',
  ANALYST: 'warning',
  VIEW_ONLY: 'secondary',
} as const;

function formatLastLogin(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

// ── Props ────────────────────────────────────────────────────────────────────

interface UserTableProps {
  users: SettingsUser[];
  onEdit: (user: SettingsUser) => void;
  onDisable: (user: SettingsUser) => void;
  onDelete: (user: SettingsUser) => void;
}

// ── Component ────────────────────────────────────────────────────────────────

export function UserTable({ users, onEdit, onDisable, onDelete }: UserTableProps) {
  // Build columns inline so handlers are captured in closure without needing
  // to rememoize the whole column array on every render — the ColumnDef render
  // functions already close over stable callbacks passed as props.
  const columns: ColumnDef<SettingsUser>[] = [
    {
      key: 'firstName',
      label: 'Name',
      sortable: true,
      render: (_, row) => (
        <div className="flex items-center gap-3">
          <div
            aria-hidden="true"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#3d7fff]/15 text-xs font-semibold text-[#3d7fff]"
          >
            {row.firstName.charAt(0)}
            {row.lastName.charAt(0)}
          </div>
          <div>
            <p className="text-sm font-medium text-[#e8eaed]">
              {row.firstName} {row.lastName}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'email',
      label: 'Email',
      sortable: true,
      render: (v) => (
        <span className="text-sm text-[#8c939e]">{v as string}</span>
      ),
    },
    {
      key: 'role',
      label: 'Role',
      sortable: true,
      render: (v) => {
        const role = v as UserRole;
        const variant = ROLE_BADGE_VARIANT[role] ?? 'secondary';
        return (
          <Badge variant={variant as 'purple' | 'info' | 'warning' | 'secondary'}>
            {ROLE_LABELS[role]}
          </Badge>
        );
      },
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (v) => <StatusBadge status={v as string} />,
    },
    {
      key: 'lastLogin',
      label: 'Last Login',
      sortable: true,
      render: (v) => (
        <span className="text-sm text-[#8c939e] tabular-nums">
          {formatLastLogin(v as string | null)}
        </span>
      ),
    },
    {
      key: 'id',
      label: '',
      className: 'w-10',
      render: (_, row) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-[#8c939e] hover:text-[#e8eaed]"
              aria-label={`Actions for ${row.firstName} ${row.lastName}`}
            >
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-40">
            <DropdownMenuItem
              onClick={() => onEdit(row)}
              className="gap-2 cursor-pointer"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => onDisable(row)}
              className="gap-2 cursor-pointer"
              disabled={row.status === 'DISABLED'}
            >
              <Ban className="h-3.5 w-3.5" />
              {row.status === 'DISABLED' ? 'Disabled' : 'Disable'}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => onDelete(row)}
              className="gap-2 cursor-pointer text-[#e8504a] focus:text-[#e8504a]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={users}
      searchKey="email"
      pageSize={10}
      emptyMessage="No users found."
    />
  );
}
