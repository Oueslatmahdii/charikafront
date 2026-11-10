"use server";

/**
 * Account Server Actions (signed-in users).
 *
 * Every action checks authentication itself (requireAccessToken): Server
 * Actions are public HTTP endpoints, so we never rely on the page having
 * checked it before.
 */

import { refresh } from "next/cache";
import { redirect } from "next/navigation";

import { ApiError, api } from "@/lib/api";
import { SESSION_EXPIRED_PATH, requireAccessToken } from "@/lib/dal";
import { fieldErrorsFromDetails, messageForCode } from "@/lib/errors";
import { setSession } from "@/lib/session";
import type { FormState, TokenResponse } from "@/lib/types";
import {
  compactErrors,
  validateFullName,
  validateNewPassword,
} from "@/lib/validation";

function text(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

function errorState(
  error: unknown,
  values?: Record<string, string>,
): FormState {
  if (!(error instanceof ApiError)) throw error;
  if (error.status === 401) redirect(SESSION_EXPIRED_PATH);
  return {
    status: "error",
    message: messageForCode(error.code, error.message),
    fieldErrors: fieldErrorsFromDetails(error.details),
    retryAfter: error.code === "account_locked" ? error.retryAfter : undefined,
    values,
  };
}

export async function updateProfile(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const token = await requireAccessToken();
  const fullName = text(formData, "full_name").trim();
  const values = { full_name: fullName };

  const nameError = validateFullName(fullName);
  if (nameError)
    return { status: "error", fieldErrors: { full_name: nameError }, values };

  try {
    await api("/users/me", {
      method: "PATCH",
      token,
      body: { full_name: fullName },
    });
  } catch (error) {
    return errorState(error, values);
  }
  refresh(); // re-render the page so the header shows the new name
  return { status: "success", message: "Profile updated.", values };
}

export async function changePassword(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const token = await requireAccessToken();
  const current = text(formData, "current_password");
  const next = text(formData, "new_password");
  const confirm = text(formData, "confirm_password");

  const fieldErrors = compactErrors({
    current_password: current ? undefined : "Enter your current password.",
    new_password: validateNewPassword(next),
    confirm_password: next === confirm ? undefined : "Passwords don't match.",
  });
  if (Object.keys(fieldErrors).length) return { status: "error", fieldErrors };

  try {
    const tokens = await api<TokenResponse>("/users/me/password", {
      method: "POST",
      token,
      body: { current_password: current, new_password: next },
    });
    // The backend ended every session and returned new tokens for this device.
    await setSession(tokens);
  } catch (error) {
    const state = errorState(error);
    if (error instanceof ApiError && error.code === "incorrect_password") {
      state.fieldErrors = { current_password: state.message ?? "" };
      state.message = undefined;
    }
    if (error instanceof ApiError && error.code === "password_unchanged") {
      state.fieldErrors = { new_password: state.message ?? "" };
      state.message = undefined;
    }
    return state;
  }
  return {
    status: "success",
    message: "Password changed. You've been signed out on all other devices.",
    submittedAt: Date.now(),
  };
}
