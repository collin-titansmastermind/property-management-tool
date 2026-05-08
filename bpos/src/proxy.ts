import { type NextRequest, NextResponse } from "next/server";
import { getSessionForMiddleware } from "@/lib/supabase/middleware";

/**
 * Route protection proxy (Next.js 16 — formerly "middleware").
 *
 * Rules:
 *  - /dashboard/* routes require an authenticated session → redirect to /login
 *  - /login redirects authenticated users → redirect to /dashboard
 *
 * The export MUST be named `proxy` in Next.js 16.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const { response, user } = await getSessionForMiddleware(request);

  const isDashboardRoute = pathname.startsWith("/dashboard");
  const isLoginRoute = pathname === "/login";

  // Protect dashboard routes — unauthenticated → send to login
  if (isDashboardRoute && !user) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirectTo", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Already authenticated → skip the login page
  if (isLoginRoute && user) {
    const redirectTo =
      request.nextUrl.searchParams.get("redirectTo") ?? "/dashboard";
    return NextResponse.redirect(new URL(redirectTo, request.url));
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all routes except:
     * - _next/static  (static files)
     * - _next/image   (image optimization)
     * - favicon.ico
     * - public assets (png, jpg, svg, etc.)
     */
    "/((?!_next/static|_next/image|favicon\\.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
