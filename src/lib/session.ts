import "server-only";

/**
 * Read/write the session cookies. Writing only works inside Server Actions
 * and Route Handlers (HTTP can't set cookies after a page starts streaming).
 */

import { cookies } from "next/headers";

import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  accessCookieOptions,
  refreshCookieOptions,
} from "./auth-cookies";
import type { TokenResponse } from "./types";

export async function setSession(tokens: TokenResponse): Promise<void> {
  const store = await cookies();
  store.set(
    ACCESS_COOKIE,
    tokens.access_token,
    accessCookieOptions(tokens.expires_in),
  );
  store.set(REFRESH_COOKIE, tokens.refresh_token, refreshCookieOptions());
}

export async function clearSession(): Promise<void> {
  const store = await cookies();
  store.delete(ACCESS_COOKIE);
  store.delete(REFRESH_COOKIE);
}

export async function getAccessToken(): Promise<string | undefined> {
  return (await cookies()).get(ACCESS_COOKIE)?.value;
}

export async function getRefreshToken(): Promise<string | undefined> {
  return (await cookies()).get(REFRESH_COOKIE)?.value;
}
