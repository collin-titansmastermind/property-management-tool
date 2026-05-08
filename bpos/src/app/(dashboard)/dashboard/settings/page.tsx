'use client';

import * as React from 'react';
import { UserPlus, Bell, Layers } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { UserTable } from '@/components/modules/settings/user-table';
import { InviteUserDialog } from '@/components/modules/settings/invite-user-dialog';
import { ThresholdForm } from '@/components/modules/settings/threshold-form';
import { PropertyGroupManager } from '@/components/modules/settings/property-group-manager';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import {
  generateSettingsUsers,
  generateAlertThresholds,
  generatePropertyGroups,
  generateProperties,
  type SettingsUser,
} from '@/lib/seed-data';

// ── Page ──────────────────────────────────────────────────────────────────────

export default function SettingsPage() {
  // ── Data ──────────────────────────────────────────────────────────────────
  const allProperties = React.useMemo(() => generateProperties(), []);
  const [users, setUsers] = React.useState<SettingsUser[]>(() => generateSettingsUsers());
  const thresholds = React.useMemo(() => generateAlertThresholds(), []);
  const propertyGroups = React.useMemo(() => generatePropertyGroups(), []);

  // ── Invite / Edit dialog ──────────────────────────────────────────────────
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
        prev.map((u) =>
          u.id === editTarget.id
            ? { ...u, ...values }
            : u
        )
      );
    } else {
      const newId = Math.max(0, ...users.map((u) => u.id)) + 1;
      setUsers((prev) => [
        ...prev,
        {
          id: newId,
          ...values,
          status: 'INVITED',
          lastLogin: null,
        },
      ]);
    }
  }

  // ── Disable confirmation ──────────────────────────────────────────────────
  const [disableTarget, setDisableTarget] = React.useState<SettingsUser | null>(null);

  function handleDisableUser(user: SettingsUser) {
    setDisableTarget(user);
  }

  function confirmDisable() {
    if (!disableTarget) return;
    setUsers((prev) =>
      prev.map((u) =>
        u.id === disableTarget.id ? { ...u, status: 'DISABLED' } : u
      )
    );
    setDisableTarget(null);
  }

  // ── Delete confirmation ───────────────────────────────────────────────────
  const [deleteTarget, setDeleteTarget] = React.useState<SettingsUser | null>(null);

  function handleDeleteUser(user: SettingsUser) {
    setDeleteTarget(user);
  }

  function confirmDelete() {
    if (!deleteTarget) return;
    setUsers((prev) => prev.filter((u) => u.id !== deleteTarget.id));
    setDeleteTarget(null);
  }

  return (
    <div className="space-y-6">
      {/* ── Page header ──────────────────────────────────────────────────── */}
      <div>
        <h1 className="font-display text-2xl font-semibold text-[#e8eaed]">
          Settings
        </h1>
        <p className="mt-0.5 text-sm text-[#8c939e]">
          Manage users, alert thresholds, and property groups
        </p>
      </div>

      {/* ── Tabs ─────────────────────────────────────────────────────────── */}
      <Tabs defaultValue="users" className="space-y-6">
        <TabsList className="w-full sm:w-auto">
          <TabsTrigger value="users" className="gap-2">
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            Users
          </TabsTrigger>
          <TabsTrigger value="thresholds" className="gap-2">
            <Bell className="h-4 w-4" aria-hidden="true" />
            Alert Thresholds
          </TabsTrigger>
          <TabsTrigger value="groups" className="gap-2">
            <Layers className="h-4 w-4" aria-hidden="true" />
            Property Groups
          </TabsTrigger>
        </TabsList>

        {/* ── Tab: Users ─────────────────────────────────────────────────── */}
        <TabsContent value="users" className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#e8eaed]">Team Members</h2>
              <p className="text-sm text-[#8c939e]">
                {users.filter((u) => u.status === 'ACTIVE').length} active,{' '}
                {users.filter((u) => u.status === 'INVITED').length} pending invite
              </p>
            </div>
            <Button onClick={handleInviteUser} size="sm" className="gap-2 self-start sm:self-auto">
              <UserPlus className="h-4 w-4" />
              Invite User
            </Button>
          </div>

          <UserTable
            users={users}
            onEdit={handleEditUser}
            onDisable={handleDisableUser}
            onDelete={handleDeleteUser}
          />
        </TabsContent>

        {/* ── Tab: Alert Thresholds ───────────────────────────────────────── */}
        <TabsContent value="thresholds" className="space-y-4">
          <div>
            <h2 className="text-base font-semibold text-[#e8eaed]">Alert Thresholds</h2>
            <p className="text-sm text-[#8c939e]">
              Configure when the system surfaces warnings and alerts across your portfolio
            </p>
          </div>
          <ThresholdForm initialValues={thresholds} />
        </TabsContent>

        {/* ── Tab: Property Groups ────────────────────────────────────────── */}
        <TabsContent value="groups" className="space-y-4">
          <div>
            <h2 className="text-base font-semibold text-[#e8eaed]">Property Groups</h2>
            <p className="text-sm text-[#8c939e]">
              Organize properties into groups for reporting, filtering, and user access control
            </p>
          </div>
          <PropertyGroupManager
            groups={propertyGroups}
            properties={allProperties}
          />
        </TabsContent>
      </Tabs>

      {/* ── Dialogs ───────────────────────────────────────────────────────── */}
      <InviteUserDialog
        open={inviteOpen}
        onOpenChange={setInviteOpen}
        editUser={editTarget}
        properties={allProperties}
        onSubmit={handleUserSubmit}
      />

      <ConfirmDialog
        open={Boolean(disableTarget)}
        onOpenChange={(open) => { if (!open) setDisableTarget(null); }}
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
        onOpenChange={(open) => { if (!open) setDeleteTarget(null); }}
        title="Delete User"
        description={
          deleteTarget
            ? `Permanently delete ${deleteTarget.firstName} ${deleteTarget.lastName}'s account? This cannot be undone and all their activity history will be removed.`
            : ''
        }
        confirmLabel="Delete User"
        variant="destructive"
        onConfirm={confirmDelete}
      />
    </div>
  );
}
