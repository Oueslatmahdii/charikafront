/**
 * Turns backend error codes into messages for humans.
 *
 * The backend always answers errors as {"error": {code, message, details, request_id}}.
 * We branch on the stable `code`, never on the English `message`.
 */

import type { ApiErrorDetail } from "./types";

const MESSAGES: Record<string, string> = {
  invalid_credentials: "That email and password don't match. Please try again.",
  account_locked:
    "Too many failed attempts. Your account is temporarily locked.",
  account_disabled:
    "This account is disabled. Contact support if you think this is a mistake.",
  conflict: "An account with this email already exists.",
  incorrect_password: "Your current password is incorrect.",
  password_unchanged:
    "Your new password must be different from the current one.",
  invalid_token:
    "This link is invalid or has expired. Please request a new one.",
  not_authenticated: "Your session has ended. Please sign in again.",
  permission_denied: "Your role in this organization doesn't allow that.",
  not_found: "This organization doesn't exist or you're no longer a member.",
  last_owner:
    "An organization needs at least one active owner. Make someone else owner first.",
  cannot_modify_self:
    "You can't change your own membership. To step away, leave the organization.",
  already_member: "This person is already a member of the organization.",
  invitation_pending: "This email already has a pending invitation.",
  invalid_invitation: "This invitation link is invalid.",
  invitation_expired:
    "This invitation has expired. Ask the person who invited you for a new one.",
  invitation_not_pending:
    "This invitation was already used, declined or cancelled.",
  invitation_email_mismatch:
    "This invitation was sent to a different email address.",
  already_processing: "This document is being processed right now.",
  assistant_unavailable:
    "The assistant is unavailable right now (is Ollama running?). Please try again.",
  email_not_verified: "Confirm your email address first (check your inbox).",
  too_many_requests: "Please wait a moment before trying again.",
  validation_error: "Please check the highlighted fields.",
  backend_unavailable:
    "We can't reach the server right now. Please try again in a moment.",
  internal_error: "Something went wrong on our side. Please try again.",
};

export function messageForCode(code: string, fallback?: string): string {
  // Plan limits: the backend's message names the exact limit ("The Free plan
  // allows 25 documents.") — keep it and say how to get more.
  if (code === "plan_limit_reached")
    return `${fallback ?? "Your plan's limit is reached."} An owner can upgrade the plan in Billing.`;
  return MESSAGES[code] ?? fallback ?? MESSAGES.internal_error;
}

/**
 * Backend validation details → { fieldName: message }.
 * "body.email" becomes "email"; only the first message per field is kept.
 */
export function fieldErrorsFromDetails(
  details: unknown,
): Record<string, string> {
  if (!Array.isArray(details)) return {};
  const result: Record<string, string> = {};
  for (const detail of details as ApiErrorDetail[]) {
    if (!detail?.field) continue;
    const name = detail.field.split(".").at(-1);
    if (name && !(name in result))
      result[name] = humanizeValidationMessage(detail);
  }
  return result;
}

function humanizeValidationMessage(detail: ApiErrorDetail): string {
  switch (detail.type) {
    case "string_too_short":
      return detail.message.replace(/^String should have/, "Must have");
    case "string_too_long":
      return detail.message.replace(/^String should have/, "Must have");
    case "missing":
      return "This field is required.";
    case "value_error":
      return detail.message.replace(
        /^value is not a valid email address: /,
        "",
      );
    default:
      return detail.message;
  }
}

/** "4 min 30 s" style countdown text. */
export function formatDuration(totalSeconds: number): string {
  const seconds = Math.max(0, Math.ceil(totalSeconds));
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  if (minutes === 0) return `${rest} s`;
  return rest === 0 ? `${minutes} min` : `${minutes} min ${rest} s`;
}
