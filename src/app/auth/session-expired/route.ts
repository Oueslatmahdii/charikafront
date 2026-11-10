/**
 * GET /auth/session-expired
 *
 * Pages can't delete cookies while rendering, so when the backend rejects the
 * token (expired, account suspended...), lib/dal.ts redirects here. This Route
 * Handler deletes the session cookies, then sends the user to the login page.
 * Without it: dashboard → login (cookie still there) → dashboard → ... loop.
 */

import { NextResponse, type NextRequest } from "next/server";

import { ACCESS_COOKIE, REFRESH_COOKIE } from "@/lib/auth-cookies";

export function GET(request: NextRequest) {
  const response = NextResponse.redirect(
    new URL("/login?expired=1", request.url),
  );
  response.cookies.delete(ACCESS_COOKIE);
  response.cookies.delete(REFRESH_COOKIE);
  return response;
}
