/**
 * Document processing through the REAL background worker (Docker):
 * requires `docker compose up -d` in the backend (db, redis, worker).
 */
import { expect, test, type Page } from "./fixtures";

import {
  createOrganization,
  register,
  sampleFile,
  uniqueEmail,
} from "./helpers";

async function uploadFiles(
  page: Page,
  orgId: string,
  files: { name: string; mimeType: string; buffer: Buffer }[],
) {
  await page.goto(`/organizations/${orgId}/documents`);
  await expect(
    page.getByRole("button", { name: "Browse files" }),
  ).toBeEnabled();
  await page.getByLabel("Choose files to upload").setInputFiles(files);
}

const list = (page: Page) =>
  page.getByRole("region", { name: "Documents", exact: true });

test.describe("document processing (live worker)", () => {
  test("status goes to Ready by itself, then the extracted text is readable", async ({
    page,
  }) => {
    test.slow();
    await register(page, uniqueEmail("p-ready"));
    const orgId = await createOrganization(page, "Processing Co");
    await uploadFiles(page, orgId, [
      {
        name: "Atlas contract.pdf",
        mimeType: "application/pdf",
        buffer: sampleFile("text_pdf"),
      },
      {
        name: "Handbook.docx",
        mimeType: "application/octet-stream",
        buffer: sampleFile("rich_docx"),
      },
    ]);

    // No reload: the page refreshes itself while documents are pending.
    const row = list(page)
      .getByRole("listitem")
      .filter({ hasText: "Atlas contract" });
    await expect(row.getByText("Ready · 2 pages")).toBeVisible({
      timeout: 60_000,
    });
    await expect(
      list(page)
        .getByRole("listitem")
        .filter({ hasText: "Handbook" })
        .getByText(/Ready · \d+ section/),
    ).toBeVisible({ timeout: 60_000 });

    await row
      .getByRole("link", { name: "Atlas contract", exact: true })
      .click();
    await expect(page).toHaveURL(
      new RegExp(`/organizations/${orgId}/documents/[0-9a-f-]{36}$`),
    );
    await expect(
      page.getByRole("heading", { name: "Extracted text" }),
    ).toBeVisible();
    const pageTwo = page.getByRole("listitem").filter({ hasText: "Page 2" });
    await expect(
      pageTwo.getByText("Invoices are due within 30 days"),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Documents", exact: true }).first(),
    ).toBeVisible();
  });

  test("a password-protected PDF fails with a clear reason and can be retried", async ({
    page,
  }) => {
    test.slow();
    await register(page, uniqueEmail("p-fail"));
    const orgId = await createOrganization(page, "Failing Co");
    await uploadFiles(page, orgId, [
      {
        name: "locked.pdf",
        mimeType: "application/pdf",
        buffer: sampleFile("encrypted_pdf"),
      },
    ]);

    const row = list(page).getByRole("listitem").filter({ hasText: "locked" });
    await expect(row.getByText("Failed")).toBeVisible({ timeout: 60_000 });
    await expect(row.getByText(/password-protected/)).toBeVisible();

    await row.getByRole("button", { name: "Try again" }).click();
    // Queued again, processed again by the worker → same clear reason.
    await expect(row.getByText(/password-protected/)).toBeVisible({
      timeout: 60_000,
    });

    await row.getByRole("link", { name: "locked", exact: true }).click();
    await expect(
      page.getByText("This document couldn't be read"),
    ).toBeVisible();
  });
});
