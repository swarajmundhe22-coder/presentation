import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

// Middleware is retained as a pass-through. Auth enforcement is handled client-side
// by apiFetch (in utils/api.ts) which reads the localStorage token and redirects
// to /auth/login on 401 responses. This avoids the mismatch between localStorage
// token storage (used by all auth flows) and cookie-based middleware checks.
//
// The matcher is retained but only for future use (e.g., CSP headers, route metadata).

export function middleware(_request: NextRequest) {
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard",
    "/dashboard/:path*",
    "/projects",
    "/projects/:path*",
    "/simulations",
    "/simulations/:path*",
    "/reports",
    "/reports/:path*",
    "/materials",
    "/materials/:path*",
    "/environments",
    "/environments/:path*",
    "/visualization/:path*",
    "/admin/:path*",
    "/intelligence/:path*",
    "/infrastructure",
    "/infrastructure/:path*",
    "/billing/:path*",
    "/copilot/:path*",
    "/ops/:path*",
    "/dossier/:path*",
  ],
};
