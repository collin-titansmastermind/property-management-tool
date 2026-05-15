'use client';

import * as React from 'react';
import { UserPlus, Search, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { UserTable } from '@/components/modules/settings/user-table';
import { InviteUserDialog } from '@/components/modules/settings/invite-user-dialog';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import {
  generateSettingsUsers,
  generateProperties,
  type SettingsUser,
  type UserRole,
  type UserStatus,
} from '@/lib/seed-data';

// ── Filter types ───────────────────────────────────────────────────────────────

type RoleFilter = UserRole | 'ALL';
type StatusFilter = UserStatus | 'ALL';

// ── Component ──────────────────────────────────────────────────────────────────

export function UsersSettings() {
  const [users, setUsers] = React.useState<SettingsUser[]>(() => generateSettingsUsers());
  const allProperties = React.useMemo(() => generateProperties(), []);

  // Filters
  const [searchQuery, setSearchQuery] = React.useState('');
  const [roleFilter, setRoleFilter] = React.useState<RoleFilter>('ALL');
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>('ALL');

  // Invite / edit dialog
  const [inviteOpen, setInviteOpen] = React.useState(false);
  const [editTarget, setEditTarget] = React.useState<SettingsUser | null>(null);

  function handleInviteUser() {
    setEditTarget(null);
    setInviteOpen(true);
  }

  function handleEditUser(user: SettingsUser) {
    setEditTarget(user);
    setInviteOpen(true);
  }

  function handleUserSubmit(values: {
    firstName: string;
    lastName: string;
    email: string;
    role: SettingsUser['role'];
    propertyIds: number[];
  }) {
    if (editTarget) {
      setUsers((prev) =>
        prev.map((u) => (u.id === editTarget.id ? { ...u, ...values } : u))
      );
    } else {
      const newId = Math.max(0, ...users.map((u) => u.id)) + 1;
      setUsers((prev) => [
        ...prev,
        {
          id: newId,
          ...values,
          status: 'INVITED' as UserStatus,
          lastLogin: null,
        },
      ]);
    }
  }

  // Disable flow
  const [disableTarget, setDisableTarget] = React.useState<SettingsUser | null>(null);

  function handleDisableUser(user: SettingsUser) {
    setDisableTarget(user);
  }

  function confirmDisable() {
    if (!disableTarget) return;
    setUsers((prev) =>
      prev.map((u) =>
        u.id === disableTarget.id ? { ...u, status: 'DISABLED' as UserStatus } : u
      )
    );
    setDisableTarget(null);
  }

  // Delete flow
  const [deleteTarget, setDeleteTarget] = React.useState<SettingsUser | null>(null);

  function handleDeleteUser(user: SettingsUser) {
    setDeleteTarget(user);
  }

  function confirmDelete() {
    if (!deleteTarget) return;
    setUsers((prev) => prev.filter((u) => u.id !== deleteTarget.id));
    setDeleteTarget(null);
  }

  // Apply filters
  const filteredUsers = React.useMemo(() => {
    let result = users;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (u) =>
          u.email.toLowerCase().includes(q) ||
          `${u.firstName} ${u.lastName}`.toLowerCase().includes(q)
      );
    }

    if (roleFilter !== 'ALL') {
      result = result.filter((u) => u.role === roleFilter);
    }

    if (statusFilter !== 'ALL') {
      result = result.filter((u) => u.status === statusFilter);
    }

    return result;
  }, [users, searchQuery, roleFilter, statusFilter]);

  const activeCount = users.filter((u) => u.status === 'ACTIVE').length;
  const invitedCount = users.filter((u) => u.status === 'INVITED').length;

  return (
    <div className="space-y-5">
      {/* ── Header row ──────────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-[var(--foreground)]">
            Team Members
          </h2>
          <p className="text-sm text-[var(--muted-foreground)]">
            {activeCount} active · {invitedCount} pending invite · {users.length} total
          </p>
        </div>
        <Button onClick={handleInviteUser} size="sm" className="gap-2 self-start">
          <UserPlus className="h-4 w-4" />
          Invite User
        </Button>
      </div>

      {/* ── Filter bar ──────────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        {/* Search */}
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--muted-foreground)] pointer-events-none" />
          <Input
            placeholder="Search by name or email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>

        {/* Role filter */}
        <Select
          value={roleFilter}
          onValueChange={(v) => setRoleFilter(v as RoleFilter)}
        >
          <SelectTrigger className="w-full sm:w-[160px]">
            <SelectValue placeholder="All roles" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Roles</SelectItem>
            <SelectItem value="SUPER_ADMIN">Super Admin</SelectItem>
            <SelectItem value="ADMIN">Admin</SelectItem>
            <SelectItem value="ANALYST">Analyst</SelectItem>
            <SelectItem value="VIEW_ONLY">View Only</SelectItem>
          </SelectContent>
        </Select>

        {/* Status filter */}
        <Select
          value={statusFilter}
          onValueChange={(v) => setStatusFilter(v as StatusFilter)}
        >
          <SelectTrigger className="w-full sm:w-[160px]">
            <SelectValue placeholder="All statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Statuses</SelectItem>
            <SelectItem value="ACTIVE">Active</SelectItem>
            <SelectItem value="INVITED">Invited</SelectItem>
            <SelectItem value="DISABLED">Disabled</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* ── Table ───────────────────────────────────────────────────────────── */}
      <UserTable
        users={filteredUsers}
        onEdit={handleEditUser}
        onDisable={handleDisableUser}
        onDelete={handleDeleteUser}
      />

      {/* ── Dialogs ─────────────────────────────────────────────────────────── */}
      <InviteUserDialog
        open={inviteOpen}
        onOpenChange={setInviteOpen}
        editUser={editTarget}
        properties={allProperties}
        onSubmit={handleUserSubmit}
      />

      <ConfirmDialog
        open={Boolean(disableTarget)}
        onOpenChange={(open) => {
          if (!open) setDisableTarget(null);
        }}
        title="Disable User"
        description={
          disableTarget
            ? `Disable access for ${disableTarget.firstName} ${disableTarget.lastName}? They will no longer be able to log in. You can re-enable them later.`
            : ''
        }
        confirmLabel="Disable User"
        variant="destructive"
        onConfirm={confirmDisable}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete User"
        description={
          deleteTarget
            ? `Permanently delete ${deleteTarget.firstName} ${deleteTarget.lastName}'s account? This cannot be undone.`
            : ''
        }
        confirmLabel="Delete User"
        variant="destructive"
        onConfirm={confirmDelete}
      />
    </div>
  );
}
