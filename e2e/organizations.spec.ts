import { expect, test, type Page } from "./fixtures";

import {
  addMember,
  createOrganization,
  PASSWORD,
  register,
  signOut,
  uniqueEmail,
} from "./helpers";

const switcher = (page: Page) =>
  page
    .getByRole("complementary")
    .getByRole("button", { name: /organization/i });

test.describe("organizations", () => {
  test("new user → empty state → create → lands in the organization as owner", async ({
    page,
  }) => {
    await register(page, uniqueEmail("org-create"));
    await expect(
      page.getByText("You don't belong to any organization yet."),
    ).toBeVisible();

    await page.goto("/organizations");
    await expect(page.getByText("Start your first workspace")).toBeVisible();

    const id = await createOrganization(page, "  Atlas Logistics  ");

    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Atlas Logistics",
    );
    await expect(page.getByText("Atlas Logistics is ready")).toBeVisible();
    await expect(
      page.getByRole("main").getByText("Owner").first(),
    ).toBeVisible();
    // The sidebar switcher shows it as the current organization.
    await expect(switcher(page)).toContainText("Atlas Logistics");

    await page.goto("/organizations");
    await expect(
      page.getByRole("link", { name: /Atlas Logistics/ }),
    ).toHaveAttribute("href", `/organizations/${id}`);
  });

  test("create shows a field error for an empty name", async ({ page }) => {
    await register(page, uniqueEmail("org-invalid"));
    await page.goto("/organizations/new");
    await page.getByRole("textbox", { name: "Organization name" }).fill("   ");
    await page.getByRole("button", { name: "Create organization" }).click();

    await expect(
      page.getByText("Give your organization a name."),
    ).toBeVisible();
    await expect(page).toHaveURL(/\/organizations\/new$/);
  });

  test("switcher moves between organizations", async ({ page }) => {
    await register(page, uniqueEmail("org-switch"));
    const first = await createOrganization(page, "First Co");
    await createOrganization(page, "Second Co");

    await switcher(page).click();
    await page
      .getByRole("complementary")
      .getByRole("link", { name: /First Co/ })
      .click();

    await expect(page).toHaveURL(new RegExp(`/organizations/${first}$`));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "First Co",
    );
    await expect(switcher(page)).toContainText("First Co");
  });

  test("owner renames, then deletes with name confirmation", async ({
    page,
  }) => {
    test.slow(); // longest flow: register, create, rename, delete
    await register(page, uniqueEmail("org-manage"));
    const id = await createOrganization(page, "Old Name");

    await page.getByRole("link", { name: "Settings", exact: true }).click();
    await expect(page).toHaveURL(`/organizations/${id}/settings`);
    const nameField = page.getByRole("textbox", { name: "Organization name" });
    await nameField.fill("New Name");
    await page.getByRole("button", { name: "Save name" }).click();

    await expect(page.getByText("Organization renamed.")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "New Name",
    );
    await expect(switcher(page)).toContainText("New Name");

    const deleteButton = page.getByRole("button", {
      name: "Delete organization",
    });
    await expect(deleteButton).toBeDisabled();
    await page.getByLabel("Type “New Name” to confirm").fill("New Nam");
    await expect(deleteButton).toBeDisabled();
    await page.getByLabel("Type “New Name” to confirm").fill("New Name");
    await deleteButton.click();

    await expect(page).toHaveURL(/\/organizations\?deleted=1/);
    await expect(page.getByText("Organization deleted")).toBeVisible();
    await expect(page.getByText("Start your first workspace")).toBeVisible();

    await page.goto(`/organizations/${id}`);
    await expect(
      page.getByRole("heading", { name: "Organization not found" }),
    ).toBeVisible();
  });

  test("employee sees the organization read-only", async ({ page }) => {
    const ownerEmail = uniqueEmail("org-owner");
    await register(page, ownerEmail);
    const id = await createOrganization(page, "Shared Org");
    await signOut(page);

    const employeeEmail = uniqueEmail("org-employee");
    await register(page, employeeEmail);
    addMember(id, employeeEmail, "employee");

    await page.goto(`/organizations/${id}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Shared Org",
    );
    await expect(
      page.getByRole("main").getByText("Employee").first(),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Open settings" })).toHaveCount(
      0,
    );

    await page.goto(`/organizations/${id}/settings`);
    await expect(
      page.getByText("Only owners and admins can rename it."),
    ).toBeVisible();
    await expect(
      page.getByText("Only an owner can delete the organization."),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "Save name" })).toHaveCount(
      0,
    );
    await expect(
      page.getByRole("button", { name: "Delete organization" }),
    ).toHaveCount(0);
  });

  test("non-members get the same 'not found' as a missing organization", async ({
    page,
  }) => {
    const ownerEmail = uniqueEmail("org-private");
    await register(page, ownerEmail);
    const id = await createOrganization(page, "Private Org");
    await signOut(page);

    await register(page, uniqueEmail("org-outsider"));
    for (const path of [
      `/organizations/${id}`,
      `/organizations/${id}/settings`,
      "/organizations/00000000-0000-7000-8000-000000000000",
      "/organizations/not-a-uuid",
    ]) {
      await page.goto(path);
      await expect(
        page.getByRole("heading", { name: "Organization not found" }),
        path,
      ).toBeVisible();
      await expect(page.getByText("Private Org")).toHaveCount(0);
    }
  });

  test("organization pages require sign-in", async ({ page }) => {
    await page.goto("/organizations/new");
    await expect(page).toHaveURL(/\/login\?next=%2Forganizations%2Fnew/);

    // ...and bring you back after signing in
    const email = uniqueEmail("org-next");
    await register(page, email);
    await signOut(page);
    await page.goto("/organizations");
    await expect(page).toHaveURL(/\/login\?next=%2Forganizations$/);
    await page.getByLabel("Work email").fill(email);
    await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/organizations$/);
  });
});
