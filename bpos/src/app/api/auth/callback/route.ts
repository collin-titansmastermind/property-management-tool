import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

/**
 * GET /api/auth/callback
 *
 * Supabase Auth redirect callback — exchanges the one-time `code` query
 * parameter for a session.  Supabase appends this code to the redirect URL
 * after email confirmation, OAuth, or magic-link flows.
 *
 * Query params:
 *   code        - The one-time auth code from Supabase
 *   redirectTo  - Optional path to send the user after a successful exchange
 *                 (defaults to /dashboard)
 *   error       - Supabase error code when the flow failed
 *   error_description - Human-readable description of the error
 *
 * On success  → redirect to redirectTo (default: /dashboard)
 * On failure  → redirect to /login with an error_description query param
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  const { searchParams, origin } = request.nextUrl;

  const code = searchParams.get('code');
  const redirectTo = searchParams.get('redirectTo') ?? '/dashboard';
  const errorCode = searchParams.get('error');
  const errorDescription = searchParams.get('error_description');

  // Supabase redirected here with an error (e.g., expired link)
  if (errorCode) {
    const loginUrl = new URL('/login', origin);
    loginUrl.searchParams.set(
      'error',
      errorDescription ?? 'Authentication failed. Please try again.'
    );
    return NextResponse.redirect(loginUrl);
  }

  if (!code) {
    // No code and no error — something unexpected happened
    const loginUrl = new URL('/login', origin);
    loginUrl.searchParams.set('error', 'Missing authentication code.');
    return NextResponse.redirect(loginUrl);
  }

  const supabase = await createClient();

  const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);

  if (exchangeError) {
    const loginUrl = new URL('/login', origin);
    loginUrl.searchParams.set('error', exchangeError.message);
    return NextResponse.redirect(loginUrl);
  }

  // Successful exchange — send to the intended destination
  const destination = new URL(redirectTo, origin);
  return NextResponse.redirect(destination);
}
