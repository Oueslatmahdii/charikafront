import { describe, expect, it } from "vitest";

import { initials } from "@/components/app/avatar";

import {
  fieldErrorsFromDetails,
  formatDuration,
  messageForCode,
} from "./errors";
import { passwordStrength } from "./password-strength";
import {
  safeNextPath,
  validateEmail,
  validateFullName,
  validateNewPassword,
} from "./validation";

describe("messageForCode", () => {
  it("maps known backend codes to friendly messages", () => {
    expect(messageForCode("invalid_credentials")).toMatch(/don't match/);
    expect(messageForCode("account_locked")).toMatch(/temporarily locked/);
  });

  it("falls back for unknown codes", () => {
    expect(messageForCode("brand_new_code", "Backend text")).toBe(
      "Backend text",
    );
    expect(messageForCode("brand_new_code")).toMatch(/went wrong/);
  });
});

describe("fieldErrorsFromDetails", () => {
  it("turns backend validation details into per-field messages", () => {
    const errors = fieldErrorsFromDetails([
      {
        field: "body.email",
        message:
          "value is not a valid email address: An email address must have an @-sign.",
        type: "value_error",
      },
      {
        field: "body.password",
        message: "String should have at least 8 characters",
        type: "string_too_short",
      },
      {
        field: "body.password",
        message: "second message is ignored",
        type: "x",
      },
    ]);
    expect(errors).toEqual({
      email: "An email address must have an @-sign.",
      password: "Must have at least 8 characters",
    });
  });

  it("ignores anything that isn't a list", () => {
    expect(fieldErrorsFromDetails(null)).toEqual({});
    expect(fieldErrorsFromDetails({ some: "dict" })).toEqual({});
  });
});

describe("formatDuration", () => {
  it.each([
    [5, "5 s"],
    [60, "1 min"],
    [90, "1 min 30 s"],
    [900, "15 min"],
    [-3, "0 s"],
  ])("%i seconds → %s", (seconds, text) => {
    expect(formatDuration(seconds)).toBe(text);
  });
});

describe("validation (mirrors backend rules)", () => {
  it("email", () => {
    expect(validateEmail("")).toBeDefined();
    expect(validateEmail("not-an-email")).toBeDefined();
    expect(validateEmail("  ali@example.com ")).toBeUndefined();
  });

  it("password: 8 to 128 characters", () => {
    expect(validateNewPassword("short")).toMatch(/at least 8/);
    expect(validateNewPassword("x".repeat(129))).toMatch(/at most 128/);
    expect(validateNewPassword("long-enough")).toBeUndefined();
  });

  it("full name: 1 to 100 characters after trimming", () => {
    expect(validateFullName("   ")).toBeDefined();
    expect(validateFullName("x".repeat(101))).toBeDefined();
    expect(validateFullName(" Amira ")).toBeUndefined();
  });
});

describe("safeNextPath (open-redirect protection)", () => {
  it.each(["/dashboard", "/account?tab=security", "/account#security"])(
    "allows internal path %s",
    (path) => {
      expect(safeNextPath(path)).toBe(path);
    },
  );

  it.each([
    "https://evil.com",
    "//evil.com",
    "/\\evil.com",
    "javascript:alert(1)",
    "dashboard",
    "/ok\r\nSet-Cookie: x=1",
    undefined,
    42,
  ])("rejects %s", (value) => {
    expect(safeNextPath(value)).toBe("/dashboard");
  });
});

describe("passwordStrength", () => {
  it("rewards length", () => {
    expect(passwordStrength("").score).toBe(0);
    expect(passwordStrength("abcdefg").score).toBe(0); // < 8
    expect(passwordStrength("horse-battery").score).toBeGreaterThan(
      passwordStrength("horsebat").score,
    );
    expect(
      passwordStrength("correct horse battery staple").score,
    ).toBeGreaterThanOrEqual(3);
  });

  it("penalizes common patterns", () => {
    expect(passwordStrength("password123456789").score).toBeLessThanOrEqual(1);
    expect(passwordStrength("aaaaaaaaaaaa").score).toBeLessThanOrEqual(1);
  });
});

describe("initials", () => {
  it.each([
    ["Amira Ben Salah", "AS"],
    ["ali", "AL"],
    ["  Oussema   Mosbeh ", "OM"],
  ])("%s → %s", (name, expected) => {
    expect(initials(name)).toBe(expected);
  });
});
