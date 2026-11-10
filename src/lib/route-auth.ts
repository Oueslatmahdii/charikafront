import "server-only";

/**
 * Authentication for API route handlers under /api/* (file upload/download).
 *
 * proxy.ts deliberately skips /api/*: the proxy buffers request bodies in
 * memory and silently truncates them above 10 MB, which would corrupt
 * uploads. So these routes refresh the access token themselves.
 */

import type { NextRequest, NextResponse } from "next/server";

import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  accessCookieOptions,
  refreshCookieOptions,
} from "./auth-cookies";
import { refreshTokens, type RefreshResult } from "./token-refresh";

export type RouteAuth = {
  /** Access token to send to FastAPI, if the user has a valid session. */
  token?: string;
  /** Apply refreshed/cleared cookies to the response. */
  finish: <R extends NextResponse>(response: R) => R;
};

export async function routeAuth(request: NextRequest): Promise<RouteAuth> {
  const access = request.cookies.get(ACCESS_COOKIE)?.value;
  const refresh = request.cookies.get(REFRESH_COOKIE)?.value;
  let refreshed: RefreshResult | undefined;

  if (!access && refresh) refreshed = await refreshTokens(refresh);

  const token =
    access ??
    (refreshed?.kind === "ok" ? refreshed.tokens.access_token : undefined);

  return {
    token,
    finish(response) {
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
    },
  };
}

/**
 * CSRF guard for state-changing route handlers: the request must come from
 * our own pages. (SameSite=Lax cookies already block cross-site POSTs; this
 * is defense in depth, like Server Actions' built-in Origin check.)
 */
export function isSameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  const host =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
