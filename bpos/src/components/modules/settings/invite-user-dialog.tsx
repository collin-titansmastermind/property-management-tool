'use client';

import * as React from 'react';
import { X, Check } from 'lucide-react';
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { SettingsUser, UserRole } from '@/lib/seed-data';
import type { Property } from '@/lib/seed-data';

// ── Types ─────────────────────────────────────────────────────────────────────

export interface UserFormValues {
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
  propertyIds: number[];
}

interface InviteUserDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** When provided, the dialog is in "edit" mode with pre-filled values */
  editUser?: SettingsUser | null;
  properties: Property[];
  onSubmit: (values: UserFormValues) => void;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

const ROLE_OPTIONS: { value: UserRole; label: string; description: string }[] = [
  { value: 'SUPER_ADMIN', label: 'Super Admin', description: 'Full access to all settings and data' },
  { value: 'ADMIN', label: 'Admin', description: 'Manage properties, users, and reports' },
  { value: 'ANALYST', label: 'Analyst', description: 'View and edit analytics across assigned properties' },
  { value: 'VIEW_ONLY', label: 'View Only', description: 'Read-only access to assigned properties' },
];

const EMPTY_FORM: UserFormValues = {
  firstName: '',
  lastName: '',
  email: '',
  role: 'ANALYST',
  propertyIds: [],
};

function toFormValues(user: SettingsUser): UserFormValues {
  return {
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    role: user.role,
    propertyIds: user.propertyIds,
  };
}

// ── Property multi-select ─────────────────────────────────────────────────────

interface PropertyMultiSelectProps {
  properties: Property[];
  selected: number[];
  onChange: (ids: number[]) => void;
}

function PropertyMultiSelect({ properties, selected, onChange }: PropertyMultiSelectProps) {
  function toggle(id: number) {
    onChange(
      selected.includes(id)
        ? selected.filter((x) => x !== id)
        : [...selected, id]
    );
  }

  function toggleAll() {
    if (selected.length === properties.length) {
      onChange([]);
    } else {
      onChange(properties.map((p) => p.id));
    }
  }

  const allSelected = selected.length === properties.length;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs text-[#8c939e]">
          {selected.length} of {properties.length} selected
        </span>
        <button
          type="button"
          onClick={toggleAll}
          className="text-xs text-[#3d7fff] hover:text-[#3d7fff]/80 transition-colors"
        >
          {allSelected ? 'Deselect all' : 'Select all'}
        </button>
      </div>
      <div className="max-h-[160px] overflow-y-auto rounded-md border border-[var(--border)] bg-[var(--input)]">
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
              <div className="min-w-0 flex-1">
                <p className="truncate text-[#e8eaed]">{prop.name}</p>
                <p className="truncate text-[10px] text-[#8c939e]">
                  {prop.city}, {prop.state}
                </p>
              </div>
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

// ── Validation ────────────────────────────────────────────────────────────────

interface FormErrors {
  firstName?: string;
  lastName?: string;
  email?: string;
}

function validate(values: UserFormValues): FormErrors {
  const errors: FormErrors = {};
  if (!values.firstName.trim()) errors.firstName = 'First name is required';
  if (!values.lastName.trim()) errors.lastName = 'Last name is required';
  if (!values.email.trim()) {
    errors.email = 'Email is required';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
    errors.email = 'Enter a valid email address';
  }
  return errors;
}

// ── Main dialog ───────────────────────────────────────────────────────────────

export function InviteUserDialog({
  open,
  onOpenChange,
  editUser,
  properties,
  onSubmit,
}: InviteUserDialogProps) {
  const isEdit = Boolean(editUser);
  const [form, setForm] = React.useState<UserFormValues>(EMPTY_FORM);
  const [errors, setErrors] = React.useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  // Sync form state when dialog opens or editUser changes
  React.useEffect(() => {
    if (open) {
      setForm(editUser ? toFormValues(editUser) : EMPTY_FORM);
      setErrors({});
    }
  }, [open, editUser]);

  function setField<K extends keyof UserFormValues>(key: K, value: UserFormValues[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    // Clear error for the changed field
    if (key in errors) {
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const validation = validate(form);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }
    setIsSubmitting(true);
    // Simulate async — in real app this would be an API call
    setTimeout(() => {
      setIsSubmitting(false);
      onSubmit(form);
      onOpenChange(false);
    }, 400);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? 'Edit User' : 'Invite User'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="space-y-5 mt-1">
          {/* Name row */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="firstName">First Name</Label>
              <Input
                id="firstName"
                value={form.firstName}
                onChange={(e) => setField('firstName', e.target.value)}
                placeholder="First"
                autoComplete="given-name"
                aria-invalid={Boolean(errors.firstName)}
              />
              {errors.firstName && (
                <p className="text-xs text-[#e8504a]">{errors.firstName}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="lastName">Last Name</Label>
              <Input
                id="lastName"
                value={form.lastName}
                onChange={(e) => setField('lastName', e.target.value)}
                placeholder="Last"
                autoComplete="family-name"
                aria-invalid={Boolean(errors.lastName)}
              />
              {errors.lastName && (
                <p className="text-xs text-[#e8504a]">{errors.lastName}</p>
              )}
            </div>
          </div>

          {/* Email */}
          <div className="space-y-1.5">
            <Label htmlFor="email">Email Address</Label>
            <Input
              id="email"
              type="email"
              value={form.email}
              onChange={(e) => setField('email', e.target.value)}
              placeholder="user@example.com"
              autoComplete="email"
              aria-invalid={Boolean(errors.email)}
            />
            {errors.email && (
              <p className="text-xs text-[#e8504a]">{errors.email}</p>
            )}
          </div>

          {/* Role */}
          <div className="space-y-1.5">
            <Label htmlFor="role">Role</Label>
            <Select
              value={form.role}
              onValueChange={(v) => setField('role', v as UserRole)}
            >
              <SelectTrigger id="role">
                <SelectValue placeholder="Select a role" />
              </SelectTrigger>
              <SelectContent>
                {ROLE_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    <div className="flex flex-col gap-0.5">
                      <span className="font-medium">{opt.label}</span>
                      <span className="text-[11px] text-[#8c939e]">
                        {opt.description}
                      </span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Property access */}
          <div className="space-y-1.5">
            <Label>Property Access</Label>
            <PropertyMultiSelect
              properties={properties}
              selected={form.propertyIds}
              onChange={(ids) => setField('propertyIds', ids)}
            />
            <p className="text-[11px] text-[#8c939e]">
              Super Admins and Admins automatically have access to all properties.
            </p>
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
                  {isEdit ? 'Saving…' : 'Sending…'}
                </span>
              ) : isEdit ? (
                'Save Changes'
              ) : (
                'Send Invite'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
