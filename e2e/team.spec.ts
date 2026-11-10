import { expect, test, type Page } from "./fixtures";

import {
  PASSWORD,
  addMember,
  confirmEmail,
  createOrganization,
  invitationLink,
  login,
  register,
  signOut,
  uniqueEmail,
} from "./helpers";

const main = (page: Page) => page.getByRole("main");

async function invite(page: Page, orgId: string, email: string, role?: string) {
  await page.goto(`/organizations/${orgId}/team`);
  await page.getByLabel("Email address").fill(email);
  if (role)
    await page
      .getByRole("group", { name: "Role" })
      .getByText(role, { exact: true })
      .click();
  await page.getByRole("button", { name: "Send invitation" }).click();
  await expect(page.getByText(`Invitation sent to ${email}.`)).toBeVisible();
}

test.describe("invitations", () => {
  test("invite a new person → they sign up from the link → accept → member", async ({
    page,
  }) => {
    test.slow();
    const ownerEmail = uniqueEmail("t-owner");
    const inviteeEmail = uniqueEmail("t-invitee");
    await register(page, ownerEmail, "Olivia Owner");
    const orgId = await createOrganization(page, "Atlas Team");

    await invite(page, orgId, inviteeEmail, "Admin");
    const pending = page.getByRole("region", { name: "Pending invitations" });
    await expect(pending.getByText(inviteeEmail)).toBeVisible();
    await signOut(page);

    // The invitee opens the emailed link, signed out.
    const link = invitationLink(inviteeEmail);
    await page.goto(link);
    await expect(
      page.getByRole("heading", { name: "Atlas Team" }),
    ).toBeVisible();
    await expect(page.getByText("Olivia Owner")).toBeVisible();
    await page.getByRole("link", { name: "Create account" }).click();

    // Registration: email pre-filled, then straight back to the invitation.
    await expect(page.getByLabel("Work email")).toHaveValue(inviteeEmail);
    await page.getByLabel("Full name").fill("Nora New");
    await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page).toHaveURL(/\/invitations\/accept\?token=/);

    await page.getByRole("button", { name: "Accept invitation" }).click();
    await expect(page).toHaveURL(
      new RegExp(`/organizations/${orgId}\\?joined=1`),
    );
    await expect(page.getByText("Welcome to Atlas Team")).toBeVisible();
    await expect(main(page).getByText("Admin").first()).toBeVisible();

    // The used link is now dead.
    await page.goto(link);
    await expect(page.getByText("This invitation can't be used")).toBeVisible();
  });

  test("signed in with another account → told so, offered to switch", async ({
    page,
  }) => {
    const ownerEmail = uniqueEmail("t-owner2");
    const inviteeEmail = uniqueEmail("t-invitee2");
    await register(page, ownerEmail);
    const orgId = await createOrganization(page, "Mismatch Co");
    await invite(page, orgId, inviteeEmail);

    // Still signed in as the OWNER, open the invitee's link.
    await page.goto(invitationLink(inviteeEmail));
    await expect(
      page.getByText(`You're signed in as ${ownerEmail}`),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Accept invitation" }),
    ).toHaveCount(0);

    await page
      .getByRole("button", { name: `Sign in with ${inviteeEmail}` })
      .click();
    await expect(page).toHaveURL(/\/login\?next=%2Finvitations%2Faccept/);
  });

  test("decline, invalid link", async ({ page }) => {
    const ownerEmail = uniqueEmail("t-owner3");
    const inviteeEmail = uniqueEmail("t-invitee3");
    await register(page, inviteeEmail);
    await signOut(page);
    await register(page, ownerEmail);
    const orgId = await createOrganization(page, "Declined Co");
    await invite(page, orgId, inviteeEmail);
    const link = invitationLink(inviteeEmail);
    await signOut(page);

    await login(page, inviteeEmail);
    await expect(page).toHaveURL(/\/dashboard/);
    await page.goto(link);
    await page.getByRole("button", { name: "Decline" }).click();
    await expect(page.getByText("Invitation declined.")).toBeVisible();

    await page.goto("/invitations/accept?token=not-a-real-token");
    await expect(
      page.getByText("This invitation link is invalid"),
    ).toBeVisible();
  });

  test("owner cancels a pending invitation (two-step)", async ({ page }) => {
    await register(page, uniqueEmail("t-owner4"));
    const orgId = await createOrganization(page, "Cancel Co");
    const email = uniqueEmail("t-cancelled");
    await invite(page, orgId, email);

    const pending = page.getByRole("region", { name: "Pending invitations" });
    await pending.getByRole("button", { name: "Cancel invitation" }).click();
    await pending
      .getByRole("button", { name: "Click again to cancel it" })
      .click();

    await expect(pending.getByText(email)).toHaveCount(0);
    await expect(
      pending.getByText("No invitations waiting for an answer."),
    ).toBeVisible();
  });
});

test.describe("team management", () => {
  test("owner suspends, reactivates, promotes and removes a member", async ({
    page,
  }) => {
    test.slow();
    const memberEmail = uniqueEmail("t-member");
    await register(page, memberEmail, "Emma Employee");
    await signOut(page);
    await register(page, uniqueEmail("t-boss"), "Olivia Owner");
    const orgId = await createOrganization(page, "Manage Co");
    addMember(orgId, memberEmail, "employee");

    await page.goto(`/organizations/${orgId}/team`);
    const members = page.getByRole("region", { name: /Members/ });
    const row = members
      .getByRole("listitem")
      .filter({ hasText: "Emma Employee" });
    const menu = () =>
      row.getByRole("button", { name: "Actions for Emma Employee" });

    await menu().click();
    await page.getByRole("button", { name: "Suspend access" }).click();
    await expect(row.getByText("Suspended")).toBeVisible();

    await menu().click();
    await page.getByRole("button", { name: "Reactivate access" }).click();
    await expect(row.getByText("Suspended")).toHaveCount(0);

    await menu().click();
    await page.getByRole("button", { name: /Make\s*Admin/ }).click();
    await expect(row.getByText("Admin")).toBeVisible();

    await menu().click();
    await page
      .getByRole("button", { name: "Remove from organization" })
      .click();
    await page.getByRole("button", { name: "Click again to remove" }).click();
    await expect(members.getByText("Emma Employee")).toHaveCount(0);

    // The owner can't remove/change themselves and, as the only owner, can't leave.
    await expect(
      page.getByRole("button", { name: /Actions for Olivia Owner/ }),
    ).toHaveCount(0);
    await expect(page.getByText("You're the only owner")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Leave organization" }),
    ).toHaveCount(0);
  });

  test("employee sees the team read-only and can leave", async ({ page }) => {
    const ownerEmail = uniqueEmail("t-owner5");
    await register(page, ownerEmail, "Olivia Owner");
    const orgId = await createOrganization(page, "Readonly Co");
    await signOut(page);
    const employeeEmail = uniqueEmail("t-emp5");
    await register(page, employeeEmail, "Emma Employee");
    addMember(orgId, employeeEmail, "employee");

    await page.goto(`/organizations/${orgId}/team`);
    await expect(page.getByText("Olivia Owner")).toBeVisible();
    await expect(
      page.getByRole("region", { name: "Invite people" }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: /^Actions for/ }),
    ).toHaveCount(0);

    await page.getByRole("button", { name: "Leave organization" }).click();
    await page.getByRole("button", { name: "Click again to leave" }).click();
    await expect(page).toHaveURL(/\/organizations\?left=1/);
    await expect(page.getByText("You left the organization")).toBeVisible();
    await page.goto(`/organizations/${orgId}`);
    await expect(
      page.getByRole("heading", { name: "Organization not found" }),
    ).toBeVisible();
  });

  test("admin can only invite employees and can't touch the owner", async ({
    page,
  }) => {
    const ownerEmail = uniqueEmail("t-owner6");
    await register(page, ownerEmail, "Olivia Owner");
    const orgId = await createOrganization(page, "Admin Co");
    await signOut(page);
    const adminEmail = uniqueEmail("t-admin6");
    await register(page, adminEmail, "Adam Admin");
    addMember(orgId, adminEmail, "admin");

    await page.goto(`/organizations/${orgId}/team`);
    const inviteRegion = page.getByRole("region", { name: "Invite people" });
    await expect(
      inviteRegion.getByText("Employee", { exact: true }),
    ).toBeVisible();
    await expect(inviteRegion.getByText("Admin", { exact: true })).toHaveCount(
      0,
    );
    await expect(
      inviteRegion.getByText("Admins invite employees."),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Actions for Olivia Owner" }),
    ).toHaveCount(0);
  });
});

test.describe("invitation inbox (no link needed)", () => {
  test("an existing user sees the invitation on the dashboard and accepts", async ({
    page,
  }) => {
    test.slow();
    const alaEmail = uniqueEmail("t-ala");
    await register(page, alaEmail, "Ala Mza");
    await signOut(page);
    await register(page, uniqueEmail("t-mahdi"), "Mahdi Ouesleti");
    const orgId = await createOrganization(page, "Charika Test");
    await invite(page, orgId, alaEmail);
    await invite(page, orgId, uniqueEmail("t-other"));
    await signOut(page);

    await login(page, alaEmail);
    await expect(page).toHaveURL(/\/dashboard/);
    // The invitation inbox needs a confirmed email (Phase 12).
    await confirmEmail(page, alaEmail);
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/dashboard/);
    const inbox = page.getByRole("region", {
      name: "You're invited to an organization",
    });
    await expect(inbox.getByText("Charika Test")).toBeVisible();
    await expect(
      inbox.getByText("Mahdi Ouesleti invited you as"),
    ).toBeVisible();

    await inbox.getByRole("button", { name: "Accept" }).click();
    await expect(page).toHaveURL(`/organizations/${orgId}?joined=1`);
    await expect(page.getByText("Welcome to Charika Test")).toBeVisible();

    await page.goto("/dashboard");
    await expect(page.getByText("You're invited")).toHaveCount(0);
  });

  test("decline from the organizations page", async ({ page }) => {
    const userEmail = uniqueEmail("t-dec");
    await register(page, userEmail);
    await signOut(page);
    await register(page, uniqueEmail("t-dec-owner"));
    const orgId = await createOrganization(page, "Nope Co");
    await invite(page, orgId, userEmail);
    await signOut(page);

    await login(page, userEmail);
    await expect(page).toHaveURL(/\/dashboard/);
    // The invitation inbox needs a confirmed email (Phase 12).
    await confirmEmail(page, userEmail);
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/dashboard/);
    await page.goto("/organizations");
    const inbox = page.getByRole("region", { name: /You're invited/ });
    await inbox.getByRole("button", { name: "Decline" }).click();
    await expect(inbox).toHaveCount(0);
    await expect(page.getByText("Start your first workspace")).toBeVisible();
  });
});
