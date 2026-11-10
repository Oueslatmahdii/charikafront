"use server";

/**
 * Authentication Server Actions. They run ONLY on the Next.js server:
 * the browser sends the form, this code calls FastAPI, stores the tokens in
 * httpOnly cookies and redirects. Tokens never reach browser JavaScript.
 */

import { redirect } from "next/navigation";

import { ApiError, api } from "@/lib/api";
import { fieldErrorsFromDetails, messageForCode } from "@/lib/errors";
import { clearSession, getRefreshToken, setSession } from "@/lib/session";
import type { FormState, TokenResponse } from "@/lib/types";
import {
  compactErrors,
  safeNextPath,
  validateEmail,
  validateFullName,
  validateNewPassword,
} from "@/lib/validation";

function text(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

/** Convert any backend error into form state. Unexpected errors are re-thrown. */
function errorState(
  error: unknown,
  values?: Record<string, string>,
): FormState {
  if (!(error instanceof ApiError)) throw error;
  return {
    status: "error",
    message: messageForCode(error.code, error.message),
    fieldErrors: fieldErrorsFromDetails(error.details),
    retryAfter: error.code === "account_locked" ? error.retryAfter : undefined,
    values,
  };
}

// --- Login -------------------------------------------------------------------------

export async function login(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const email = text(formData, "email").trim();
  const password = text(formData, "password");
  const values = { email };

  const fieldErrors = compactErrors({
    email: validateEmail(email),
    password: password ? undefined : "Password is required.",
  });
  if (Object.keys(fieldErrors).length)
    return { status: "error", fieldErrors, values };

  try {
    const tokens = await api<TokenResponse>("/auth/login", {
      method: "POST",
      body: { email, password },
    });
    await setSession(tokens);
  } catch (error) {
    return errorState(error, values);
  }
  // redirect() works by throwing, so it must stay OUTSIDE try/catch.
  redirect(safeNextPath(formData.get("next")));
}

// --- Register (then sign in automatically) ---------------------------------------

export async function register(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const fullName = text(formData, "full_name").trim();
  const email = text(formData, "email").trim();
  const password = text(formData, "password");
  const values = { full_name: fullName, email };

  const fieldErrors = compactErrors({
    full_name: validateFullName(fullName),
    email: validateEmail(email),
    password: validateNewPassword(password),
  });
  if (Object.keys(fieldErrors).length)
    return { status: "error", fieldErrors, values };

  try {
    await api("/auth/register", {
      method: "POST",
      body: { email, password, full_name: fullName },
    });
    const tokens = await api<TokenResponse>("/auth/login", {
      method: "POST",
      body: { email, password },
    });
    await setSession(tokens);
  } catch (error) {
    const state = errorState(error, values);
    if (error instanceof ApiError && error.code === "conflict") {
      state.fieldErrors = {
        email: "An account with this email already exists.",
      };
      state.message = undefined;
    }
    return state;
  }
  // Back to where the user came from (e.g. an invitation), else the welcome page.
  redirect(safeNextPath(formData.get("next"), "/dashboard?welcome=1"));
}

// --- Forgot / reset password ----------------------------------------------------------

export async function requestPasswordReset(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const email = text(formData, "email").trim();
  const emailError = validateEmail(email);
  if (emailError)
    return {
      status: "error",
      fieldErrors: { email: emailError },
      values: { email },
    };

  try {
    await api("/auth/forgot-password", { method: "POST", body: { email } });
  } catch (error) {
    return errorState(error, { email });
  }
  // Same answer whether or not the account exists (the backend does the same).
  return {
    status: "success",
    message:
      "If an account exists for this email, we've sent a link to reset your password.",
    values: { email },
  };
}

export async function resetPassword(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const token = text(formData, "token");
  const password = text(formData, "password");
  const confirm = text(formData, "confirm_password");

  const fieldErrors = compactErrors({
    password: validateNewPassword(password),
    confirm_password:
      password === confirm ? undefined : "Passwords don't match.",
  });
  if (!token)
    return { status: "error", message: messageForCode("invalid_token") };
  if (Object.keys(fieldErrors).length) return { status: "error", fieldErrors };

  try {
    await api("/auth/reset-password", {
      method: "POST",
      body: { token, new_password: password },
    });
  } catch (error) {
    const state = errorState(error);
    // The backend calls the new password "new_password"; our field is "password".
    if (state.fieldErrors?.new_password)
      state.fieldErrors = { password: state.fieldErrors.new_password };
    return state;
  }
  // All sessions were ended by the reset, including any in this browser.
  await clearSession();
  redirect("/login?reset=1");
}

// --- Logout ------------------------------------------------------------------------

export async function logout(): Promise<void> {
  const refreshToken = await getRefreshToken();
  if (refreshToken) {
    try {
      await api("/auth/logout", {
        method: "POST",
        body: { refresh_token: refreshToken },
      });
    } catch {
      // Even if the backend is unreachable, the user is logged out locally.
    }
  }
  await clearSession();
  redirect("/login?logged_out=1");
}
