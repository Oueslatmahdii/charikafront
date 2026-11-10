import "server-only";

/**
 * Server-side client for the FastAPI backend.
 *
 * Only the Next.js server talks to FastAPI. The browser never sees the backend
 * URL or the tokens. `import "server-only"` makes the build FAIL if this file is
 * ever imported into code that runs in the browser.
 */

import { headers } from "next/headers";

import type { ApiErrorBody } from "./types";

/**
 * The browser's IP for the backend's per-IP rate limits: every request to the
 * API comes from THIS server, so without it all users would share one limit.
 * The backend only trusts the header from known proxies (uvicorn
 * --forwarded-allow-ips), so a client can't spoof it through us in production
 * (the load balancer appends the real address).
 */
export async function forwardedFor(): Promise<Record<string, string>> {
  try {
    const value = (await headers()).get("x-forwarded-for");
    return value ? { "X-Forwarded-For": value } : {};
  } catch {
    return {}; // outside a request (build time)
  }
}

export function apiBaseUrl(): string {
  const url = process.env.API_URL;
  if (!url)
    throw new Error("API_URL is not set. Copy .env.example to .env.local.");
  return url.replace(/\/$/, "");
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: unknown,
    readonly requestId?: string,
    readonly retryAfter?: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type ApiOptions = {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  token?: string;
};

export async function api<T>(
  path: string,
  { method = "GET", body, token }: ApiOptions = {},
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl()}${path}`, {
      method,
      headers: {
        ...(await forwardedFor()),
        Accept: "application/json",
        ...(body !== undefined && { "Content-Type": "application/json" }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: "no-store", // user-specific data: never cache
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new ApiError(503, "backend_unavailable", "Backend unreachable");
  }

  if (response.status === 204) return undefined as T;

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const error = (data as ApiErrorBody | null)?.error;
    const retryAfter = Number(response.headers.get("retry-after")) || undefined;
    throw new ApiError(
      response.status,
      error?.code ?? "internal_error",
      error?.message ?? `HTTP ${response.status}`,
      error?.details,
      error?.request_id,
      retryAfter,
    );
  }
  return data as T;
}
