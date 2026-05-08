'use client';

import { useState } from 'react';
import { Search, Bell } from 'lucide-react';
import { Breadcrumb } from './breadcrumb';
import { UserMenu } from './user-menu';

// ── Header ─────────────────────────────────────────────────────────────────────

export function Header() {
  const [showSearch, setShowSearch] = useState(false);

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-white/[0.07] bg-[#13161b] px-4 sm:px-6">
      {/* Left: Breadcrumb */}
      <div className="min-w-0 flex-1">
        <Breadcrumb />
      </div>

      {/* Right: Actions */}
      <div className="flex shrink-0 items-center gap-1 pl-4">
        {/* Search */}
        {showSearch ? (
          <div className="relative">
            <Search
              size={14}
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[#555c66]"
              aria-hidden="true"
            />
            <input
              autoFocus
              type="search"
              placeholder="Search…"
              onBlur={() => setShowSearch(false)}
              className="h-8 w-48 rounded-lg border border-white/[0.07] bg-[#1a1e25] pl-8 pr-3 text-sm text-[#e8eaed] placeholder-[#555c66] focus:border-[#3d7fff] focus:outline-none focus:ring-2 focus:ring-[#3d7fff]/20"
            />
          </div>
        ) : (
          <button
            onClick={() => setShowSearch(true)}
            aria-label="Open search"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#555c66] transition-colors hover:bg-[#1a1e25] hover:text-[#8c939e]"
          >
            <Search size={15} aria-hidden="true" />
          </button>
        )}

        {/* Notifications (placeholder) */}
        <button
          aria-label="Notifications"
          className="relative flex h-8 w-8 items-center justify-center rounded-lg text-[#555c66] transition-colors hover:bg-[#1a1e25] hover:text-[#8c939e]"
        >
          <Bell size={15} aria-hidden="true" />
          {/* Unread indicator dot — placeholder */}
          <span
            aria-hidden="true"
            className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[#3d7fff]"
          />
        </button>

        {/* User menu */}
        <UserMenu />
      </div>
    </header>
  );
}
