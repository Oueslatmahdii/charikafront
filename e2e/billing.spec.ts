import { expect, test } from "./fixtures";

import {
  addMember,
  createOrganization,
  login,
  PASSWORD,
  register,
  signOut,
  uniqueEmail,
} from "./helpers";

test("owner upgrades to Pro through checkout, then cancels and resumes", async ({
  page,
}) => {
  await register(page, uniqueEmail("billing-owner"));
  const id = await createOrganization(page, "Billing Co");

  await page.getByRole("link", { name: "Billing" }).click();
  await expect(page).toHaveURL(`/organizations/${id}/billing`);
  await expect(page.getByTestId("current-plan")).toHaveText("Free");
  await expect(page.getByText("No invoices yet.")).toBeVisible();
  await expect(
    page.getByRole("progressbar", { name: "Members (incl. pending invitations)" }),
  ).toBeVisible();

  // Failed payment first: nothing changes.
  await page.getByRole("button", { name: "Upgrade to Pro" }).click();
  await expect(page).toHaveURL(/\/billing\/checkout\?session=/);
  await expect(page.getByRole("heading", { name: "Pro plan" })).toBeVisible();
  await page.getByRole("button", { name: "Simulate a failed payment" }).click();
  await expect(page.getByText("The payment failed")).toBeVisible();
  await expect(page.getByTestId("current-plan")).toHaveText("Free");

  // Then a successful one.
  await page.getByRole("button", { name: "Upgrade to Pro" }).click();
  await page.getByRole("button", { name: /^Pay / }).click();
  await expect(page.getByText("Payment received")).toBeVisible();
  await expect(page.getByTestId("current-plan")).toHaveText("Pro");
  const invoices = page.getByRole("region", { name: "Invoices" });
  await expect(invoices.getByText("Paid")).toBeVisible();
  await expect(invoices.getByText("Failed")).toBeVisible();

  await page.getByRole("button", { name: "Cancel subscription" }).click();
  await page.getByRole("button", { name: "Click again to cancel" }).click();
  await expect(page.getByText(/moves to Free at the end of the period/)).toBeVisible();
  await page.getByRole("button", { name: "Resume subscription" }).click();
  await expect(page.getByRole("button", { name: "Cancel subscription" })).toBeVisible();
});

test("admins see billing read-only; employees don't see it", async ({ page }) => {
  test.slow(); // three accounts
  const owner = uniqueEmail("billing-o");
  const admin = uniqueEmail("billing-a");
  const employee = uniqueEmail("billing-e");
  await register(page, admin);
  await signOut(page);
  await register(page, employee);
  await signOut(page);
  await register(page, owner);
  const id = await createOrganization(page, "Roles Billing");
  addMember(id, admin, "admin");
  addMember(id, employee, "employee");
  await signOut(page);

  await login(page, admin, PASSWORD);
  await expect(page).toHaveURL(/dashboard/);
  await page.goto(`/organizations/${id}/billing`);
  await expect(page.getByTestId("current-plan")).toHaveText("Free");
  await expect(page.getByRole("button", { name: /Upgrade to/ })).toHaveCount(0);
  await expect(page.getByText("Only an owner can change the plan.").first()).toBeVisible();
  await signOut(page);

  await login(page, employee, PASSWORD);
  await expect(page).toHaveURL(/dashboard/);
  await page.goto(`/organizations/${id}`);
  await expect(page.getByRole("link", { name: "Billing" })).toHaveCount(0);
  await page.goto(`/organizations/${id}/billing`);
  await expect(page.getByTestId("current-plan")).toHaveCount(0);
});
