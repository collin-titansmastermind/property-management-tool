'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  Handshake,
  Building2,
  BarChart3,
  Settings,
  LogOut,
  Sun,
  Moon,
  X,
} from 'lucide-react';
import { useTheme } from 'next-themes';
import { usePermission } from '@/hooks/use-permission';
import { useUser } from '@/hooks/use-user';
import { useSidebar } from '@/hooks/use-sidebar';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import type { ModuleKey } from '@/lib/auth/permissions';
import type { UserRole } from '@/lib/auth/permissions';

// ── Constants ──────────────────────────────────────────────────────────────────

const EXPANDED_WIDTH = 240;
const COLLAPSED_WIDTH = 64;

// ── Nav item shape ─────────────────────────────────────────────────────────────

type NavItem = {
  label: string;
  href: string;
  icon: React.ElementType;
  /** Module to check for permission. null = always visible. */
  module: ModuleKey | null;
  /** Roles for which this item is completely hidden regardless of permission. */
  hiddenForRoles?: UserRole[];
};

// ── Route map — 5-item streamlined navigation ──────────────────────────────────

const NAV_ITEMS: NavItem[] = [
  {
    label: 'Dashboard',
    href: '/dashboard',
    icon: LayoutDashboard,
    module: null,
  },
  {
    label: 'Deals',
    href: '/dashboard/screening',
    icon: Handshake,
    module: 'screening',
    hiddenForRoles: ['PROPERTY_MANAGER', 'DASHBOARD', 'TRACKER'],
  },
  {
    label: 'Portfolio',
    href: '/dashboard/tracking',
    icon: Building2,
    module: 'tracking',
    hiddenForRoles: ['DASHBOARD'],
  },
  {
    label: 'Analytics',
    href: '/dashboard/analytics',
    icon: BarChart3,
    module: 'dashboard',
    hiddenForRoles: ['DASHBOARD'],
  },
  {
    label: 'Settings',
    href: '/dashboard/settings',
    icon: Settings,
    module: null,
    hiddenForRoles: ['ASSET_MANAGER', 'UNDERWRITER', 'PROPERTY_MANAGER', 'READ_ONLY', 'DASHBOARD', 'TRACKER'],
  },
];

// ── Theme toggle ───────────────────────────────────────────────────────────────

function ThemeToggle({ isCollapsed }: { isCollapsed: boolean }) {
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  return (
    <button
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Light mode' : 'Dark mode'}
      className={cn(
        'flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors duration-100',
        'text-[var(--sidebar-text)] hover:bg-[var(--sidebar-item-hover)] hover:text-foreground',
        isCollapsed && 'justify-center px-0',
      )}
    >
      {isDark ? (
        <Sun size={16} aria-hidden="true" className="shrink-0" />
      ) : (
        <Moon size={16} aria-hidden="true" className="shrink-0" />
      )}
      <AnimatePresence initial={false}>
        {!isCollapsed && (
          <motion.span
            key="theme-label"
            initial={{ opacity: 0, width: 0 }}
            animate={{ opacity: 1, width: 'auto' }}
            exit={{ opacity: 0, width: 0 }}
            transition={{ duration: 0.15 }}
            className="truncate leading-none overflow-hidden"
          >
            {isDark ? 'Light mode' : 'Dark mode'}
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
}

// ── Single nav item ────────────────────────────────────────────────────────────

function NavItemLink({
  item,
  isCollapsed,
  isActive,
}: {
  item: NavItem;
  isCollapsed: boolean;
  isActive: boolean;
}) {
  const { role } = useUser();
  const perm = usePermission(item.module ?? 'dashboard');

  // Role-level hide (overrides permission check)
  if (role && item.hiddenForRoles?.includes(role)) {
    return null;
  }

  // Permission-level hide
  if (item.module !== null && perm.isHidden) {
    return null;
  }

  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      title={isCollapsed ? item.label : undefined}
      className={cn(
        'group relative flex items-center gap-3 rounded-lg py-2 text-sm transition-colors duration-100',
        isCollapsed ? 'justify-center px-0' : 'px-3',
        isActive
          ? 'bg-[var(--sidebar-item-active)] text-[var(--sidebar-text-active)] font-medium'
          : 'text-[var(--sidebar-text)] hover:bg-[var(--sidebar-item-hover)] hover:text-foreground',
      )}
    >
      {/* Left accent bar on active */}
      {isActive && (
        <span
          aria-hidden="true"
          className="absolute left-0 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-r-full bg-primary"
        />
      )}

      <Icon
        size={16}
        aria-hidden="true"
        className={cn(
          'shrink-0 transition-colors',
          isActive ? 'text-primary' : 'text-current',
        )}
      />

      <AnimatePresence initial={false}>
        {!isCollapsed && (
          <motion.span
            key={`label-${item.href}`}
            initial={{ opacity: 0, width: 0 }}
            animate={{ opacity: 1, width: 'auto' }}
            exit={{ opacity: 0, width: 0 }}
            transition={{ duration: 0.15 }}
            className="truncate leading-none overflow-hidden"
          >
            {item.label}
          </motion.span>
        )}
      </AnimatePresence>
    </Link>
  );
}

// ── User footer ────────────────────────────────────────────────────────────────

function SidebarUserFooter({ isCollapsed }: { isCollapsed: boolean }) {
  const { profile, isLoading } = useUser();
  const router = useRouter();

  async function handleLogOut() {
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
    : 'Unknown';

  const roleLabel = profile?.role
    ? (profile.role as string).replace(/_/g, ' ')
    : '';

  return (
    <div
      className={cn(
        'flex items-center gap-3 border-t pt-3',
        'border-[var(--sidebar-border)]',
        isCollapsed && 'flex-col',
      )}
    >
      {/* Avatar */}
      <div
        aria-hidden="true"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/20 text-xs font-semibold text-primary"
      >
        {isLoading ? '…' : initials}
      </div>

      <AnimatePresence initial={false}>
        {!isCollapsed && (
          <motion.div
            key="user-info"
            initial={{ opacity: 0, width: 0 }}
            animate={{ opacity: 1, width: 'auto' }}
            exit={{ opacity: 0, width: 0 }}
            transition={{ duration: 0.15 }}
            className="min-w-0 flex-1 overflow-hidden"
          >
            <p className="truncate text-sm font-medium leading-none text-foreground">
              {fullName}
            </p>
            {roleLabel && (
              <p className="mt-0.5 truncate text-[11px] text-[var(--sidebar-heading)] uppercase tracking-wider">
                {roleLabel}
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <button
        onClick={handleLogOut}
        title="Log out"
        aria-label="Log out"
        className={cn(
          'flex h-7 w-7 shrink-0 items-center justify-center rounded-md',
          'text-[var(--sidebar-text)] transition-colors hover:bg-destructive/10 hover:text-destructive',
          !isCollapsed && 'ml-auto',
        )}
      >
        <LogOut size={14} aria-hidden="true" />
      </button>
    </div>
  );
}

// ── Mobile overlay drawer ──────────────────────────────────────────────────────

function MobileDrawer({
  isOpen,
  onClose,
  children,
}: {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
}) {
  // Lock body scroll when drawer is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden"
            onClick={onClose}
            aria-hidden="true"
          />

          {/* Drawer panel */}
          <motion.div
            key="drawer"
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            className={cn(
              'fixed left-0 top-0 z-50 flex h-screen flex-col lg:hidden',
              'bg-[var(--sidebar-bg)] border-r border-[var(--sidebar-border)]',
            )}
            style={{ width: EXPANDED_WIDTH }}
          >
            {/* Close button */}
            <button
              onClick={onClose}
              aria-label="Close navigation"
              className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-lg text-[var(--sidebar-text)] hover:bg-[var(--sidebar-item-hover)] hover:text-foreground transition-colors"
            >
              <X size={16} aria-hidden="true" />
            </button>

            {children}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

// ── Sidebar inner content ──────────────────────────────────────────────────────

function SidebarContent({
  isCollapsed,
  pathname,
}: {
  isCollapsed: boolean;
  pathname: string;
}) {
  return (
    <>
      {/* Brand */}
      <div
        className={cn(
          'flex h-14 shrink-0 items-center border-b border-[var(--sidebar-border)]',
          isCollapsed ? 'justify-center px-0' : 'px-5',
        )}
      >
        <span className="text-base font-semibold tracking-tight text-foreground select-none">
          {isCollapsed ? 'B' : 'BPOS'}
        </span>
      </div>

      {/* Nav */}
      <nav
        className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-4"
        aria-label="Main navigation"
      >
        <div className="space-y-0.5">
          {NAV_ITEMS.map((item) => (
            <NavItemLink
              key={item.href}
              item={item}
              isCollapsed={isCollapsed}
              isActive={
                item.href === '/dashboard'
                  ? pathname === '/dashboard'
                  : pathname === item.href || pathname.startsWith(item.href + '/')
              }
            />
          ))}
        </div>
      </nav>

      {/* Footer */}
      <div className="shrink-0 space-y-1 px-3 pb-4">
        <ThemeToggle isCollapsed={isCollapsed} />
        <SidebarUserFooter isCollapsed={isCollapsed} />
      </div>
    </>
  );
}

// ── Sidebar — exported component ───────────────────────────────────────────────

export function Sidebar({
  mobileOpen,
  onMobileClose,
}: {
  mobileOpen?: boolean;
  onMobileClose?: () => void;
}) {
  const pathname = usePathname();
  const { isCollapsed, toggle, setCollapsed } = useSidebar();
  const sidebarRef = useRef<HTMLElement>(null);

  // Keyboard shortcut: [ to toggle sidebar
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      // Don't fire when typing in an input
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        (e.target as HTMLElement).isContentEditable
      ) {
        return;
      }
      if (e.key === '[' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        toggle();
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [toggle]);

  // Close mobile drawer on route change
  useEffect(() => {
    onMobileClose?.();
  }, [pathname, onMobileClose]);

  return (
    <>
      {/* ── Desktop sidebar ── */}
      <motion.aside
        ref={sidebarRef}
        aria-label="Sidebar navigation"
        data-collapsed={isCollapsed}
        initial={false}
        animate={{ width: isCollapsed ? COLLAPSED_WIDTH : EXPANDED_WIDTH }}
        transition={{ type: 'spring', damping: 30, stiffness: 300 }}
        className={cn(
          'hidden lg:flex flex-col h-screen shrink-0 overflow-hidden',
          'bg-[var(--sidebar-bg)] border-r border-[var(--sidebar-border)]',
          'relative z-20',
        )}
      >
        <SidebarContent isCollapsed={isCollapsed} pathname={pathname} />

        {/* Collapse toggle button — sits on the right edge */}
        <button
          onClick={toggle}
          aria-label={isCollapsed ? 'Expand sidebar ([)' : 'Collapse sidebar ([)'}
          title={isCollapsed ? 'Expand sidebar ([)' : 'Collapse sidebar ([)'}
          className={cn(
            'absolute -right-3 top-[3.5rem] z-30 flex h-6 w-6 items-center justify-center',
            'rounded-full border border-[var(--sidebar-border)] bg-[var(--sidebar-bg)]',
            'text-[var(--sidebar-text)] shadow-sm transition-colors',
            'hover:bg-[var(--sidebar-item-hover)] hover:text-foreground',
          )}
        >
          <motion.svg
            xmlns="http://www.w3.org/2000/svg"
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            animate={{ rotate: isCollapsed ? 180 : 0 }}
            transition={{ duration: 0.2 }}
            aria-hidden="true"
          >
            <path d="m15 18-6-6 6-6" />
          </motion.svg>
        </button>
      </motion.aside>

      {/* ── Mobile off-canvas drawer ── */}
      <MobileDrawer isOpen={!!mobileOpen} onClose={onMobileClose ?? (() => {})}>
        <SidebarContent isCollapsed={false} pathname={pathname} />
      </MobileDrawer>
    </>
  );
}
