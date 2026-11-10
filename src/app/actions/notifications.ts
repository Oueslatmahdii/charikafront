"use server";

/** Email verification + notification actions (Phase 12). */

import { refresh } from "next/cache";

import { errorState } from "@/lib/action-helpers";
import { ApiError, api } from "@/lib/api";
import { requireAccessToken } from "@/lib/dal";
import { messageForCode } from "@/lib/errors";
import type { FormState } from "@/lib/types";

export async function resendVerification(): Promise<FormState> {
  const token = await requireAccessToken();
  try {
    await api("/auth/resend-verification", { method: "POST", token });
  } catch (error) {
    if (error instanceof ApiError && error.code === "too_many_requests")
      return {
        status: "error",
        message: "Wait a minute before asking for another email.",
      };
    return errorState(error);
  }
  return { status: "success", message: "Sent — check your inbox." };
}

/** Confirm the email with the token from the link (button click, not page load:
 * some mail scanners open links automatically). Works signed in or out. */
export async function verifyEmail(token: string): Promise<FormState> {
  try {
    await api("/auth/verify-email", { method: "POST", body: { token } });
  } catch (error) {
    if (error instanceof ApiError)
      return {
        status: "error",
        message:
          error.status === 401
            ? "This link is invalid or has expired. Ask for a new one from your account."
            : messageForCode(error.code, error.message),
      };
    throw error;
  }
  refresh();
  return { status: "success", message: "Email confirmed." };
}

export async function markNotificationRead(id: string): Promise<void> {
  const token = await requireAccessToken();
  try {
    await api(`/users/me/notifications/${encodeURIComponent(id)}/read`, {
      method: "POST",
      token,
    });
  } catch {
    // Not critical: the bell will show it as unread once more.
  }
}

export async function markAllNotificationsRead(): Promise<void> {
  const token = await requireAccessToken();
  await api("/users/me/notifications/read-all", { method: "POST", token });
}
