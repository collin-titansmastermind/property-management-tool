'use client';

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from 'react';
import { createClient } from '@/lib/supabase/client';
import type { User } from '@supabase/supabase-js';
import type { ProfileRecord } from '@/lib/auth/guards';
import type { UserRole } from '@/lib/auth/permissions';

// ── Context value ──────────────────────────────────────────────────────────────

export type UserContextValue = {
  user: User | null;
  profile: ProfileRecord | null;
  role: UserRole | null;
  isLoading: boolean;
  error: string | null;
};

const UserContext = createContext<UserContextValue | null>(null);

// ── Provider ───────────────────────────────────────────────────────────────────

export function UserProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<ProfileRecord | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProfile = useCallback(async () => {
    try {
      const res = await fetch('/api/users/me', { credentials: 'include' });

      if (res.status === 401) {
        setProfile(null);
        return;
      }

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(
          body?.error?.message ?? `Profile fetch failed (${res.status})`
        );
      }

      const body = (await res.json()) as { data: ProfileRecord };
      setProfile(body.data);
      setError(null);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to load profile';
      setError(message);
      setProfile(null);
    }
  }, []);

  useEffect(() => {
    const supabase = createClient();

    // Initial session check
    supabase.auth.getUser().then(({ data: { user: currentUser } }) => {
      setUser(currentUser);

      if (currentUser) {
        fetchProfile().finally(() => setIsLoading(false));
      } else {
        setIsLoading(false);
      }
    });

    // Realtime subscription
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      const nextUser = session?.user ?? null;
      setUser(nextUser);

      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
        fetchProfile();
      }

      if (event === 'SIGNED_OUT') {
        setProfile(null);
        setError(null);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [fetchProfile]);

  const role = (profile?.role as UserRole) ?? null;

  return (
    <UserContext.Provider value={{ user, profile, role, isLoading, error }}>
      {children}
    </UserContext.Provider>
  );
}

// ── Hook ───────────────────────────────────────────────────────────────────────

/**
 * Reads user/profile state from the nearest UserProvider.
 * Must be used inside a <UserProvider>.
 */
export function useUserContext(): UserContextValue {
  const ctx = useContext(UserContext);
  if (!ctx) {
    throw new Error('useUserContext must be used within a <UserProvider>');
  }
  return ctx;
}
