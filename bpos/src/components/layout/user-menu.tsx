'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Settings, LogOut, ChevronDown } from 'lucide-react';
import { useUser } from '@/hooks/use-user';
import { createClient } from '@/lib/supabase/client';
import { cn } from '@/lib/utils';

// ── User menu dropdown ─────────────────────────────────────────────────────────

export function UserMenu() {
  const { profile, isLoading } = useUser();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClick);
    }
    return () => document.removeEventListener('mousedown', handleClick);
  }, [isOpen]);

  // Close on Escape
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setIsOpen(false);
    }
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  async function handleLogOut() {
    setIsOpen(false);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/login');
  }

  const initials = profile
    ? `${profile.firstName.charAt(0)}${profile.lastName.charAt(0)}`.toUpperCase()
    : '?';

  const fullName = profile
    ? `${profile.firstName} ${profile.lastName}`
    : isLoading
    ? 'Loading…'
    : 'Unknown User';

  const roleLabel = profile?.role
    ? profile.role.replace(/_/g, ' ')
    : '';

  return (
    <div ref={containerRef} className="relative">
      {/* Trigger */}
      <button
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="true"
        aria-expanded={isOpen}
        aria-label="User menu"
        className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm transition-colors hover:bg-muted"
      >
        {/* Avatar */}
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/20 text-xs font-semibold text-primary">
          {isLoading ? '…' : initials}
        </span>

        <span className="hidden max-w-[120px] truncate text-sm text-foreground sm:block">
          {isLoading ? 'Loading…' : fullName}
        </span>

        <ChevronDown
          size={13}
          className={cn(
            'shrink-0 text-muted-foreground transition-transform duration-150',
            isOpen && 'rotate-180'
          )}
          aria-hidden="true"
        />
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div
          role="menu"
          className={cn(
            'absolute right-0 top-full z-50 mt-1.5 w-56',
            'rounded-xl border border-border bg-card shadow-2xl',
            'animate-in fade-in-0 zoom-in-95 duration-100',
          )}
        >
          {/* User info header */}
          <div className="border-b border-border px-4 py-3">
            <p className="truncate text-sm font-medium text-foreground">{fullName}</p>
            {roleLabel && (
              <span className="mt-1 inline-block rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-primary">
                {roleLabel}
              </span>
            )}
            {profile?.email && (
              <p className="mt-1 truncate text-xs text-muted-foreground">{profile.email}</p>
            )}
          </div>

          {/* Actions */}
          <div className="p-1.5">
            <Link
              href="/dashboard/settings"
              role="menuitem"
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <Settings size={14} aria-hidden="true" />
              Settings
            </Link>

            <button
              role="menuitem"
              onClick={handleLogOut}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
            >
              <LogOut size={14} aria-hidden="true" />
              Log Out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
