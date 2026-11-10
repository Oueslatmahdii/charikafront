/**
 * Exchange a refresh token for a new token pair.
 *
 * Used by proxy.ts (before pages) and by the API route handlers that the
 * proxy skips (file upload/download). No "server-only" import: proxy.ts
 * can't use it, but this file never runs in the browser either.
 */

import type { TokenResponse } from "./types";

export type RefreshResult =
  | { kind: "ok"; tokens: TokenResponse }
  | { kind: "rejected" } // backend said the refresh token is invalid
  | { kind: "unavailable" }; // backend down: keep cookies, try again later

export async function refreshTokens(
  refreshToken: string,
): Promise<RefreshResult> {
  try {
    const response = await fetch(`${process.env.API_URL}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: refreshToken }),
      cache: "no-store",
      signal: AbortSignal.timeout(5_000),
    });
    if (response.ok)
      return { kind: "ok", tokens: (await response.json()) as TokenResponse };
    return response.status === 401
      ? { kind: "rejected" }
      : { kind: "unavailable" };
  } catch {
    return { kind: "unavailable" };
  }
}
