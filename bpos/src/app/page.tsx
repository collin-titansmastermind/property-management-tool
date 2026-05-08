import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

/**
 * Root page — acts as an auth-aware redirect gate.
 *
 * Authenticated  → /dashboard
 * Unauthenticated → /login
 *
 * This is a Server Component so it has access to the session cookie
 * before any HTML is sent to the browser.
 */
export default async function RootPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    redirect('/dashboard');
  } else {
    redirect('/login');
  }
}
