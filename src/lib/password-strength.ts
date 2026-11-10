/**
 * A gentle password-strength estimate for the UI meter.
 *
 * Following NIST guidance we reward LENGTH and variety, and penalize obvious
 * patterns — but we never block a password the backend accepts (8–128 chars).
 */

export type Strength = { score: 0 | 1 | 2 | 3 | 4; label: string };

const COMMON = [
  "password",
  "123456",
  "qwerty",
  "azerty",
  "letmein",
  "welcome",
  "admin",
  "iloveyou",
  "abc123",
];

export function passwordStrength(password: string): Strength {
  if (!password) return { score: 0, label: "" };

  let points = 0;
  if (password.length >= 8) points += 1;
  if (password.length >= 12) points += 1;
  if (password.length >= 16) points += 1;

  const classes = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((re) =>
    re.test(password),
  ).length;
  if (classes >= 3) points += 1;

  const lower = password.toLowerCase();
  const weak =
    COMMON.some((word) => lower.includes(word)) ||
    /^(.)\1+$/.test(password) || // "aaaaaaaa"
    /^(0123456789|123456789|abcdefgh)/.test(lower);
  if (weak) points = Math.min(points, 1);
  if (password.length < 8) points = 0;

  const score = Math.min(4, points) as Strength["score"];
  const labels = ["Too short", "Weak", "Fair", "Strong", "Excellent"];
  return { score, label: labels[score] };
}
