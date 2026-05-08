'use client';

import { useState, useCallback, useEffect } from 'react';

const STORAGE_KEY = 'bpos:sidebar:collapsed';

export type UseSidebarResult = {
  isCollapsed: boolean;
  toggle: () => void;
  setCollapsed: (value: boolean) => void;
};

/**
 * Manages sidebar collapsed state with localStorage persistence.
 * Safe to call in any Client Component.
 * Defaults to expanded (false) until localStorage is read to avoid hydration flicker.
 */
export function useSidebar(): UseSidebarResult {
  const [isCollapsed, setIsCollapsed] = useState<boolean>(false);

  // Sync from localStorage on mount (client-only)
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored !== null) {
        setIsCollapsed(stored === 'true');
      }
    } catch {
      // localStorage unavailable (SSR, private browsing) — keep default
    }
  }, []);

  const setCollapsed = useCallback((value: boolean) => {
    setIsCollapsed(value);
    try {
      localStorage.setItem(STORAGE_KEY, String(value));
    } catch {
      // ignore write failures
    }
  }, []);

  const toggle = useCallback(() => {
    setCollapsed(!isCollapsed);
  }, [isCollapsed, setCollapsed]);

  return { isCollapsed, toggle, setCollapsed };
}
