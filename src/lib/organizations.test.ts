import { describe, expect, it } from "vitest";

import { messageForCode } from "./errors";
import {
  PERMISSIONS,
  formatPrice,
  usagePercent,
  assignableRoles,
  can,
  canManageRole,
  organizationGradient,
  organizationIdFromPath,
} from "./organizations";
import type { Permission } from "./types";
import { validateOrganizationName } from "./validation";

describe("validateOrganizationName", () => {
  it("accepts 1–100 characters after trimming", () => {
    expect(validateOrganizationName("Acme")).toBeUndefined();
    expect(validateOrganizationName("  A  ")).toBeUndefined();
    expect(validateOrganizationName("x".repeat(100))).toBeUndefined();
  });

  it("rejects empty, blank and too long names", () => {
    expect(validateOrganizationName("")).toMatch(/name/);
    expect(validateOrganizationName("   ")).toMatch(/name/);
    expect(validateOrganizationName("x".repeat(101))).toMatch(/100/);
  });
});

describe("permissions (from the backend)", () => {
  it("`can` reads the organization's permission list", () => {
    const org = { permissions: ["org:read", "members:read"] as Permission[] };
    expect(can(org, "members:read")).toBe(true);
    expect(can(org, "members:manage")).toBe(false);
  });

  it("labels every backend permission exactly once", () => {
    const ids = PERMISSIONS.map((p) => p.id);
    expect(new Set(ids).size).toBe(13);
  });
});

describe("role rules (mirror app/core/permissions.py)", () => {
  it("hierarchy: owners manage everyone, admins only employees", () => {
    expect(canManageRole("owner", "owner")).toBe(true);
    expect(canManageRole("owner", "employee")).toBe(true);
    expect(canManageRole("admin", "employee")).toBe(true);
    expect(canManageRole("admin", "admin")).toBe(false);
    expect(canManageRole("admin", "owner")).toBe(false);
    expect(canManageRole("employee", "employee")).toBe(false);
  });

  it("assignable roles: owners any, admins employees, employees none", () => {
    expect(assignableRoles("owner")).toEqual(["owner", "admin", "employee"]);
    expect(assignableRoles("admin")).toEqual(["employee"]);
    expect(assignableRoles("employee")).toEqual([]);
  });
});

describe("organizationIdFromPath", () => {
  it("finds the organization in the URL", () => {
    expect(organizationIdFromPath("/organizations/abc")).toBe("abc");
    expect(organizationIdFromPath("/organizations/abc/team")).toBe("abc");
  });

  it("returns null outside an organization", () => {
    expect(organizationIdFromPath("/organizations")).toBeNull();
    expect(organizationIdFromPath("/organizations/new")).toBeNull();
    expect(organizationIdFromPath("/dashboard")).toBeNull();
  });
});

describe("organizationGradient", () => {
  it("is stable for the same id", () => {
    const id = "0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b";
    expect(organizationGradient(id)).toBe(organizationGradient(id));
    expect(organizationGradient(id)).toMatch(/^from-/);
  });
});

describe("organization error messages", () => {
  it("maps team and invitation codes", () => {
    expect(messageForCode("permission_denied")).toMatch(/role/);
    expect(messageForCode("not_found")).toMatch(/no longer a member/);
    expect(messageForCode("last_owner")).toMatch(/owner/);
    expect(messageForCode("invitation_expired")).toMatch(/expired/);
    expect(messageForCode("invitation_email_mismatch")).toMatch(
      /different email/,
    );
  });
});

describe("billing helpers", () => {
  it("formats prices", () => {
    expect(formatPrice(2900, "EUR")).toBe("€29");
    expect(formatPrice(1950, "EUR")).toBe("€19.50");
    expect(formatPrice(0, "EUR")).toBe("€0");
  });

  it("computes usage percentages (unlimited = 0, capped at 100)", () => {
    expect(usagePercent(5, 20)).toBe(25);
    expect(usagePercent(30, 20)).toBe(100);
    expect(usagePercent(30, null)).toBe(0);
  });
});
