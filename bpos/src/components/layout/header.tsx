'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { Search, Bell, Menu, X, Clock } from 'lucide-react';
import { Breadcrumb } from './breadcrumb';
import { UserMenu } from './user-menu';
import { cn } from '@/lib/utils';
import { AnimatePresence, motion } from 'framer-motion';

// ── Notification data ──────────────────────────────────────────────────────────

type Notification = {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  unread: boolean;
};

const MOCK_NOTIFICATIONS: Notification[] = [
  {
    id: '1',
    title: 'Deal entered underwriting',
    description: '427 Maple Ave has moved from screening to underwriting.',
    timestamp: '2 min ago',
    unread: true,
  },
  {
    id: '2',
    title: 'Diligence checklist completed',
    description: 'All items for 1820 Oak Street have been signed off.',
    timestamp: '1 hr ago',
    unread: true,
  },
  {
    id: '3',
    title: 'CapEx budget updated',
    description: 'Westwood Portfolio CapEx revised from $240K to $310K.',
    timestamp: '3 hrs ago',
    unread: true,
  },
];

const UNREAD_COUNT = MOCK_NOTIFICATIONS.filter((n) => n.unread).length;

// ── Search bar ─────────────────────────────────────────────────────────────────

function SearchInput({ onClose }: { onClose: () => void }) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Escape') onClose();
  }

  return (
    <motion.div
      initial={{ opacity: 0, width: 0 }}
      animate={{ opacity: 1, width: 192 }}
      exit={{ opacity: 0, width: 0 }}
      transition={{ duration: 0.15 }}
      className="relative overflow-hidden"
    >
      <Search
        size={14}
        className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground"
        aria-hidden="true"
      />
      <input
        ref={inputRef}
        type="search"
        placeholder="Search…"
        onBlur={onClose}
        onKeyDown={handleKeyDown}
        className={cn(
          'h-8 w-48 rounded-lg border border-border bg-input',
          'pl-8 pr-3 text-sm text-foreground placeholder:text-muted-foreground',
          'focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20',
        )}
        aria-label="Search"
      />
      <span className="absolute right-2.5 top-1/2 -translate-y-1/2 hidden sm:inline text-[10px] text-muted-foreground select-none">
        ⌘K
      </span>
    </motion.div>
  );
}

// ── Notification popover ───────────────────────────────────────────────────────

function NotificationPopover({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose();
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClick);
    }
    return () => document.removeEventListener('mousedown', handleClick);
  }, [isOpen, onClose]);

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    if (isOpen) {
      document.addEventListener('keydown', handleKey);
    }
    return () => document.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          ref={ref}
          key="notification-popover"
          initial={{ opacity: 0, scale: 0.95, y: -4 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: -4 }}
          transition={{ duration: 0.12 }}
          role="dialog"
          aria-label="Notifications"
          className={cn(
            'absolute right-0 top-full z-50 mt-2 w-80',
            'rounded-xl border border-border bg-popover shadow-lg',
            'origin-top-right',
          )}
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <h2 className="text-sm font-semibold text-foreground">Notifications</h2>
            {UNREAD_COUNT > 0 && (
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
                {UNREAD_COUNT} new
              </span>
            )}
          </div>

          {/* Notification list */}
          <ul className="max-h-80 overflow-y-auto divide-y divide-border">
            {MOCK_NOTIFICATIONS.map((notification) => (
              <li
                key={notification.id}
                className={cn(
                  'flex gap-3 px-4 py-3 transition-colors hover:bg-muted/50',
                  notification.unread && 'bg-primary/[0.04]',
                )}
              >
                {/* Unread dot */}
                <span className="mt-1.5 flex h-2 w-2 shrink-0 items-start">
                  {notification.unread && (
                    <span className="h-2 w-2 rounded-full bg-primary" aria-label="Unread" />
                  )}
                </span>

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-foreground leading-tight">
                    {notification.title}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground leading-snug">
                    {notification.description}
                  </p>
                  <p className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground">
                    <Clock size={10} aria-hidden="true" />
                    {notification.timestamp}
                  </p>
                </div>
              </li>
            ))}
          </ul>

          {/* Footer */}
          <div className="border-t border-border px-4 py-2.5">
            <button className="w-full text-center text-xs text-primary hover:underline transition-colors">
              Mark all as read
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ── Header ─────────────────────────────────────────────────────────────────────

export function Header({ onMenuClick }: { onMenuClick?: () => void }) {
  const [showSearch, setShowSearch] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  const closeNotifications = useCallback(() => setShowNotifications(false), []);

  // Cmd+K / Ctrl+K to open search
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setShowSearch(true);
        setShowNotifications(false);
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-border bg-card px-4 sm:px-6">
      {/* Left: mobile hamburger + breadcrumb */}
      <div className="flex min-w-0 flex-1 items-center gap-3">
        {/* Mobile menu trigger */}
        <button
          onClick={onMenuClick}
          aria-label="Open navigation menu"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground lg:hidden"
        >
          <Menu size={18} aria-hidden="true" />
        </button>

        <div className="min-w-0 flex-1">
          <Breadcrumb />
        </div>
      </div>

      {/* Right: actions */}
      <div className="flex shrink-0 items-center gap-1 pl-4">
        {/* Search */}
        <AnimatePresence mode="wait" initial={false}>
          {showSearch ? (
            <SearchInput key="search-open" onClose={() => setShowSearch(false)} />
          ) : (
            <motion.button
              key="search-btn"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.1 }}
              onClick={() => setShowSearch(true)}
              aria-label="Open search (⌘K)"
              title="Search (⌘K)"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <Search size={15} aria-hidden="true" />
            </motion.button>
          )}
        </AnimatePresence>

        {/* Notification bell */}
        <div ref={notifRef} className="relative">
          <button
            onClick={() => {
              setShowNotifications((prev) => !prev);
              setShowSearch(false);
            }}
            aria-label={`Notifications — ${UNREAD_COUNT} unread`}
            aria-haspopup="dialog"
            aria-expanded={showNotifications}
            className="relative flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <Bell size={15} aria-hidden="true" />
            {UNREAD_COUNT > 0 && (
              <span
                aria-hidden="true"
                className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[9px] font-bold text-primary-foreground"
              >
                {UNREAD_COUNT}
              </span>
            )}
          </button>

          <NotificationPopover
            isOpen={showNotifications}
            onClose={closeNotifications}
          />
        </div>

        {/* User menu */}
        <UserMenu />
      </div>
    </header>
  );
}
