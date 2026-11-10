import { expect, test } from "./fixtures";
import {
  addMember,
  createOrganization,
  login,
  register,
  signOut,
  uniqueEmail,
} from "./helpers";

test("pages are served with security headers", async ({ page }) => {
  const response = await page.goto("/login");
  const headers = response!.headers();
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["x-powered-by"]).toBeUndefined();
});

test("owners see the activity log; admins don't", async ({ page }) => {
  test.slow(); // two accounts
  const owner = uniqueEmail("audit-owner");
  const admin = uniqueEmail("audit-admin");
  await register(page, admin);
  await signOut(page);
  await register(page, owner);
  const id = await createOrganization(page, "Audited Co");
  addMember(id, admin, "admin");

  await page.goto(`/organizations/${id}/settings`);
  await page.getByRole("textbox", { name: "Organization name" }).fill("Audited Co 2");
  await page.getByRole("button", { name: "Save name" }).click();
  await expect(page.getByText("Organization renamed.")).toBeVisible();

  await page.getByRole("link", { name: "Activity" }).click();
  const log = page.getByRole("list", { name: "Activity" });
  await expect(log.getByText("renamed the organization")).toBeVisible();
  await expect(log.getByText("Audited Co → Audited Co 2")).toBeVisible();
  await expect(log.getByText("created the organization")).toBeVisible();

  // Filter: no member events yet.
  await page
    .getByRole("navigation", { name: "Filter activity" })
    .getByRole("link", { name: "Members" })
    .click();
  await expect(page).toHaveURL(/action=member\./);
  await expect(page.getByText("Nothing here yet.")).toBeVisible();
  await signOut(page);

  await login(page, admin);
  await expect(page).toHaveURL(/dashboard/);
  await page.goto(`/organizations/${id}`);
  await expect(page.getByRole("link", { name: "Activity" })).toHaveCount(0);
});
