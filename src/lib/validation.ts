/**
 * Client + server form validation that mirrors the backend rules.
 *
 * This only gives faster, friendlier feedback. The backend validates
 * everything again — it is the real security boundary.
 */

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;
export const NAME_MAX = 100;

// Deliberately simple: the backend does the strict email validation.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(value: string): string | undefined {
  const email = value.trim();
  if (!email) return "Email is required.";
  if (email.length > 320 || !EMAIL_PATTERN.test(email))
    return "Enter a valid email address.";
}

export function validateNewPassword(value: string): string | undefined {
  if (!value) return "Password is required.";
  if (value.length < PASSWORD_MIN)
    return `Use at least ${PASSWORD_MIN} characters.`;
  if (value.length > PASSWORD_MAX)
    return `Use at most ${PASSWORD_MAX} characters.`;
}

export function validateFullName(value: string): string | undefined {
  const name = value.trim();
  if (!name) return "Name is required.";
  if (name.length > NAME_MAX) return `Use at most ${NAME_MAX} characters.`;
}

export const ORGANIZATION_NAME_MAX = 100;

export function validateOrganizationName(value: string): string | undefined {
  const name = value.trim();
  if (!name) return "Give your organization a name.";
  if (name.length > ORGANIZATION_NAME_MAX)
    return `Use at most ${ORGANIZATION_NAME_MAX} characters.`;
}

/** Remove undefined entries: { email: undefined, name: "x" } → { name: "x" }. */
export function compactErrors(
  errors: Record<string, string | undefined>,
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(errors).filter((entry): entry is [string, string] =>
      Boolean(entry[1]),
    ),
  );
}

/**
 * Only allow redirects to paths inside this app ("/dashboard"), never to
 * another site ("https://evil.com" or "//evil.com"). Prevents "open redirect"
 * attacks through ?next=... links.
 */
export function safeNextPath(value: unknown, fallback = "/dashboard"): string {
  if (typeof value !== "string") return fallback;
  if (
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.startsWith("/\\")
  )
    return fallback;
  if (/[\r\n]/.test(value)) return fallback;
  return value;
}
