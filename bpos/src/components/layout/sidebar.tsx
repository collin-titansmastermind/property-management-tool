'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  BarChart3,
  TrendingUp,
  Building,
  DoorOpen,
  GitCompare,
  AlertTriangle,
  Search,
  Calculator,
  ClipboardCheck,
  UserPlus,
  Activity,
  Lock,
  Wrench,
  Settings,
  ChevronLeft,
  ChevronRight,
  LogOut,
} from 'lucide-react';
import { usePermission } from '@/hooks/use-permission';
import { useUser } from '@/hooks/use-user';
import { useSidebar } from '@/hooks/use-sidebar';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import type { ModuleKey } from '@/lib/auth/permissions';

// ── Nav item shape ─────────────────────────────────────────────────────────────

type NavItem = {
  label: string;
  href: string;
  icon: React.ElementType;
  module: ModuleKey | null; // null = always visible (dashboard, settings)
};

type NavSection = {
  heading: string;
  items: NavItem[];
};

// ── Route map ──────────────────────────────────────────────────────────────────

const NAV_SECTIONS: NavSection[] = [
  {
    heading: 'OVERVIEW',
    items: [
      { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard, module: null },
    ],
  },
  {
    heading: 'ANALYTICS',
    items: [
      { label: 'Financial Overview', href: '/dashboard/analytics',            icon: BarChart3,      module: 'dashboard' },
      { label: 'P&L',               href: '/dashboard/analytics/pl',         icon: TrendingUp,     module: 'dashboard' },
      { label: 'Occupancy',         href: '/dashboard/analytics/occupancy',  icon: Building,       module: 'dashboard' },
      { label: 'Units',             href: '/dashboard/analytics/units',      icon: DoorOpen,       module: 'dashboard' },
      { label: 'Compare',           href: '/dashboard/analytics/compare',    icon: GitCompare,     module: 'dashboard' },
      { label: 'Delinquency',       href: '/dashboard/analytics/delinquency',icon: AlertTriangle,  module: 'dashboard' },
    ],
  },
  {
    heading: 'DEAL PIPELINE',
    items: [
      { label: 'Screening',    href: '/dashboard/screening',    icon: Search,         module: 'screening' },
      { label: 'Underwriting', href: '/dashboard/underwriting', icon: Calculator,     module: 'underwriting' },
      { label: 'Diligence',    href: '/dashboard/diligence',    icon: ClipboardCheck, module: 'diligence' },
    ],
  },
  {
    heading: 'OPERATIONS',
    items: [
      { label: 'Onboarding', href: '/dashboard/onboarding', icon: UserPlus, module: 'onboarding' },
      { label: 'Tracking',   href: '/dashboard/tracking',   icon: Activity, module: 'tracking' },
      { label: 'PlanLock',   href: '/dashboard/planlock',   icon: Lock,     module: 'planlock' },
      { label: 'CapEx',      href: '/dashboard/capex',      icon: Wrench,   module: 'capex' },
    ],
  },
  {
    heading: 'ADMIN',
    items: [
      { label: 'Settings', href: '/dashboard/settings', icon: Settings, module: null },
    ],
  },
];

// ── Permission-aware nav item ──────────────────────────────────────────────────

function NavItemLink({
  item,
  isCollapsed,
  isActive,
}: {
  item: NavItem;
  isCollapsed: boolean;
  isActive: boolean;
}) {
  // Modules that are null (Dashboard, Settings) are always visible.
  // For permission-gated items, call the hook at the top level so hooks
  // aren't called conditionally. We always call it but only use the
  // result when module is not null.
  const perm = usePermission(item.module ?? 'dashboard');

  // Hide if the module is permission-gated and the user has no access
  if (item.module !== null && perm.isHidden) {
    return null;
  }

  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      title={isCollapsed ? item.label : undefined}
      className={[
        'group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-all duration-150',
        isCollapsed ? 'justify-center px-0' : '',
        isActive
          ? 'bg-[#1a1e25] text-[#e8eaed] font-medium'
          : 'text-[#8c939e] hover:bg-[#1a1e25] hover:text-[#e8eaed]',
      ].join(' ')}
    >
      {/* Active left-bar accent */}
      {isActive && (
        <span
          aria-hidden="true"
          className="absolute left-0 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-r-full bg-[#3d7fff]"
        />
      )}

      <Icon
        size={16}
        className={[
          'shrink-0 transition-colors',
          isActive ? 'text-[#3d7fff]' : 'text-current',
        ].join(' ')}
        aria-hidden="true"
      />

      {!isCollapsed && (
        <span className="truncate leading-none">{item.label}</span>
      )}
    </Link>
  );
}

// ── NavSection ─────────────────────────────────────────────────────────────────

function SidebarSection({
  section,
  isCollapsed,
  pathname,
}: {
  section: NavSection;
  isCollapsed: boolean;
  pathname: string;
}) {
  // Check if any item in this section would be visible before rendering heading.
  // We render items regardless; the NavItemLink handles its own visibility.
  return (
    <div className="space-y-0.5">
      {!isCollapsed && (
        <p className="mb-1 px-3 text-[10px] font-semibold uppercase tracking-widest text-[#555c66]">
          {section.heading}
        </p>
      )}
      {section.items.map((item) => (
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
    : 'Loading…';

  const roleLabel = profile?.role ?? '';

  return (
    <div
      className={[
        'flex items-center gap-3 border-t border-white/[0.07] pt-3',
        isCollapsed ? 'flex-col' : '',
      ].join(' ')}
    >
      {/* Avatar */}
      <div
        aria-hidden="true"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#3d7fff]/20 text-xs font-semibold text-[#3d7fff]"
      >
        {isLoading ? '…' : initials}
      </div>

      {!isCollapsed && (
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium leading-none text-[#e8eaed]">
            {fullName}
          </p>
          {roleLabel && (
            <p className="mt-0.5 truncate text-[11px] text-[#555c66] uppercase tracking-wider">
              {roleLabel.replace(/_/g, ' ')}
            </p>
          )}
        </div>
      )}

      <button
        onClick={handleLogOut}
        title="Log out"
        aria-label="Log out"
        className="ml-auto flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[#555c66] transition-colors hover:bg-[#1a1e25] hover:text-[#e8504a]"
      >
        <LogOut size={14} aria-hidden="true" />
      </button>
    </div>
  );
}

// ── Sidebar ────────────────────────────────────────────────────────────────────

export function Sidebar() {
  const pathname = usePathname();
  const { isCollapsed, toggle } = useSidebar();

  return (
    <aside
      data-collapsed={isCollapsed}
      className={[
        'group/sidebar relative flex h-screen flex-col bg-[#13161b] transition-all duration-200',
        'border-r border-white/[0.07]',
        isCollapsed ? 'w-16' : 'w-64',
      ].join(' ')}
    >
      {/* ── Brand ── */}
      <div
        className={[
          'flex h-14 shrink-0 items-center border-b border-white/[0.07]',
          isCollapsed ? 'justify-center px-0' : 'px-5',
        ].join(' ')}
      >
        <span className="font-display text-base font-semibold tracking-tight text-[#e8eaed]">
          {isCollapsed ? 'B' : 'BPOS'}
        </span>
      </div>

      {/* ── Nav ── */}
      <nav
        className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-4"
        aria-label="Main navigation"
      >
        <div className="space-y-5">
          {NAV_SECTIONS.map((section) => (
            <SidebarSection
              key={section.heading}
              section={section}
              isCollapsed={isCollapsed}
              pathname={pathname}
            />
          ))}
        </div>
      </nav>

      {/* ── Footer ── */}
      <div className="shrink-0 px-3 pb-4">
        <SidebarUserFooter isCollapsed={isCollapsed} />

        {/* Collapse toggle */}
        <button
          onClick={toggle}
          aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className={[
            'mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-white/[0.07]',
            'py-1.5 text-xs text-[#555c66] transition-colors hover:bg-[#1a1e25] hover:text-[#8c939e]',
          ].join(' ')}
        >
          {isCollapsed ? (
            <ChevronRight size={14} aria-hidden="true" />
          ) : (
            <>
              <ChevronLeft size={14} aria-hidden="true" />
              <span>Collapse</span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
}
