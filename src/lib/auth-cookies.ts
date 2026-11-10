/**
 * Cookie names and options for the session.
 *
 * Both tokens live in httpOnly cookies: JavaScript running in the browser
 * (including any malicious script) cannot read them. Only the Next.js server
 * reads them and forwards the access token to FastAPI.
 *
 * Shared by proxy.ts and the server code, so no "server-only" import here.
 */

export const ACCESS_COOKIE = "charika_at";
export const REFRESH_COOKIE = "charika_rt";

/** Keep in sync with REFRESH_TOKEN_EXPIRE_DAYS on the backend. */
const REFRESH_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;

/** Expire our copy of the access token a bit early, so it's refreshed before the backend rejects it. */
const ACCESS_EARLY_EXPIRY_SECONDS = 30;

const base = {
  httpOnly: true, // not readable by browser JavaScript
  secure: process.env.NODE_ENV === "production", // HTTPS only in production
  sameSite: "lax" as const, // not sent on cross-site POSTs (CSRF protection)
  path: "/",
};

export function accessCookieOptions(expiresInSeconds: number) {
  return {
    ...base,
    maxAge: Math.max(60, expiresInSeconds - ACCESS_EARLY_EXPIRY_SECONDS),
  };
}

export function refreshCookieOptions() {
  return { ...base, maxAge: REFRESH_MAX_AGE_SECONDS };
}
