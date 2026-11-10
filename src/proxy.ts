/**
 * Proxy (formerly "middleware"): runs on the server BEFORE each page or
 * Server Action request.
 *
 * 1. Token refresh: the access-token cookie expires after ~15 min. If it's
 *    gone but the refresh-token cookie is still there, exchange it for a new
 *    pair here — the one place that runs before rendering AND can set cookies.
 * 2. Optimistic redirects: no session → protected pages redirect to /login;
 *    signed in → /login and /register redirect to /dashboard.
 *
 * Security note: this is a fast pre-check only. The real check happens in
 * lib/dal.ts, where the backend verifies the token on every request.
 */

import { NextResponse, type NextRequest } from "next/server";

import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  accessCookieOptions,
  refreshCookieOptions,
} from "@/lib/auth-cookies";
import { refreshTokens, type RefreshResult } from "@/lib/token-refresh";

const PROTECTED_PREFIXES = ["/dashboard", "/account", "/organizations"];
const GUEST_ONLY_PATHS = ["/login", "/register", "/forgot-password"];

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  let accessToken = request.cookies.get(ACCESS_COOKIE)?.value;
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;

  let refreshed: RefreshResult | undefined;
  if (!accessToken && refreshToken) {
    refreshed = await refreshTokens(refreshToken);
    if (refreshed.kind === "ok") {
      accessToken = refreshed.tokens.access_token;
      // Make the NEW tokens visible to the page rendering this very request.
      request.cookies.set(ACCESS_COOKIE, refreshed.tokens.access_token);
      request.cookies.set(REFRESH_COOKIE, refreshed.tokens.refresh_token);
    } else if (refreshed.kind === "rejected") {
      request.cookies.delete(REFRESH_COOKIE);
    }
  }

  const isProtected = PROTECTED_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );
  const isGuestOnly = GUEST_ONLY_PATHS.includes(pathname);

  let response: NextResponse;
  if (isProtected && !accessToken) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", pathname + search);
    response = NextResponse.redirect(login);
  } else if (isGuestOnly && accessToken) {
    response = NextResponse.redirect(new URL("/dashboard", request.url));
  } else {
    // Continue, forwarding the (possibly updated) cookies to the page.
    response = NextResponse.next({ request: { headers: request.headers } });
  }

  // Tell the browser to store / forget the cookies.
  if (refreshed?.kind === "ok") {
    response.cookies.set(
      ACCESS_COOKIE,
      refreshed.tokens.access_token,
      accessCookieOptions(refreshed.tokens.expires_in),
    );
    response.cookies.set(
      REFRESH_COOKIE,
      refreshed.tokens.refresh_token,
      refreshCookieOptions(),
    );
  } else if (refreshed?.kind === "rejected") {
    response.cookies.delete(ACCESS_COOKIE);
    response.cookies.delete(REFRESH_COOKIE);
  }
  return response;
}

export const config = {
  matcher: [
    {
      // Everything except static files, images and /api/*. The proxy buffers
      // request bodies and SILENTLY truncates them above 10 MB, which would
      // corrupt file uploads; /api/* route handlers check and refresh the
      // session themselves (lib/route-auth.ts).
      source:
        "/((?!api/|_next/static|_next/image|favicon.ico|icon.svg|.*\\.(?:svg|png|jpg|jpeg|webp|ico)$).*)",
      // ...and except link prefetches: refreshing during a background prefetch
      // could race with the real navigation (two refreshes, same token).
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
