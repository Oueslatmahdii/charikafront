import "server-only";

/**
 * Small helpers shared by Server Actions (a "use server" file may only export
 * async functions, so they live here).
 */

import { redirect } from "next/navigation";

import { ApiError } from "./api";
import { SESSION_EXPIRED_PATH } from "./dal";
import { fieldErrorsFromDetails, messageForCode } from "./errors";
import type { FormState } from "./types";

/** A string field from a form ("" if missing). */
export function text(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

/**
 * Backend error → form state. A rejected session (401) ends it locally;
 * anything that isn't an API error is a bug and is re-thrown.
 */
export function errorState(
  error: unknown,
  values?: Record<string, string>,
): FormState {
  if (!(error instanceof ApiError)) throw error;
  if (error.status === 401) redirect(SESSION_EXPIRED_PATH);
  return {
    status: "error",
    message: messageForCode(error.code, error.message),
    fieldErrors: fieldErrorsFromDetails(error.details),
    values,
  };
}

export function orgPath(organizationId: string, suffix = ""): string {
  return `/organizations/${encodeURIComponent(organizationId)}${suffix}`;
}
