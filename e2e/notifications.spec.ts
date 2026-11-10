/**
 * Email verification and notifications through the REAL pipeline:
 * API → outbox → worker → SMTP → Mailpit (needs docker compose up -d).
 */
import { expect, test } from "./fixtures";

import {
  createOrganization,
  linkIn,
  register,
  sampleFile,
  uniqueEmail,
  waitForEmail,
} from "./helpers";

test("confirm the email from the real email, banner disappears", async ({
  page,
}) => {
  test.slow();
  const email = uniqueEmail("n-verify");
  await register(page, email);
  const banner = page
    .getByRole("status")
    .filter({ hasText: "Confirm your email address" });
  await expect(banner).toBeVisible();

  const text = await waitForEmail(email, "Confirm your email");
  await page.goto(linkIn(text));
  await page.getByRole("button", { name: "Confirm my email" }).click();
  await expect(page.getByText("Your email is confirmed")).toBeVisible();

  await page.getByRole("link", { name: "Continue to CharikaIA" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  await expect(banner).toHaveCount(0);
});

test("the bell shows that a document is ready and links to it", async ({
  page,
}) => {
  test.slow();
  await register(page, uniqueEmail("n-bell"));
  const orgId = await createOrganization(page, "Bell Co");
  await page.goto(`/organizations/${orgId}/documents`);
  await expect(
    page.getByRole("button", { name: "Browse files" }),
  ).toBeEnabled();
  await page.getByLabel("Choose files to upload").setInputFiles([
    {
      name: "Bell contract.pdf",
      mimeType: "application/pdf",
      buffer: sampleFile("text_pdf"),
    },
  ]);
  await expect(page.getByText("Ready · 2 pages")).toBeVisible({
    timeout: 90_000,
  });

  await page.reload(); // the bell refreshes every minute; reload instead of waiting
  const bell = page
    .getByRole("complementary")
    .getByRole("button", { name: /Notifications \(1 unread\)/ });
  await expect(bell).toBeVisible();
  await bell.click();
  await page.getByRole("link", { name: /“Bell contract” is ready/ }).click();
  await expect(page).toHaveURL(
    new RegExp(`/organizations/${orgId}/documents/[0-9a-f-]{36}$`),
  );
  await expect(
    page
      .getByRole("complementary")
      .getByRole("button", { name: "Notifications", exact: true }),
  ).toBeVisible();
});
