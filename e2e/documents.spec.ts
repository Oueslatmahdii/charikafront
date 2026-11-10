import { expect, test, type Page } from "./fixtures";

import {
  addMember,
  createOrganization,
  register,
  signOut,
  uniqueEmail,
} from "./helpers";

const PDF = Buffer.from(
  "%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF\n",
);
const TXT = Buffer.from("Invoices are due within 30 days.\n");

type Upload = { name: string; mimeType: string; buffer: Buffer };

async function openDocuments(page: Page, orgId: string) {
  await page.goto(`/organizations/${orgId}/documents`);
}

/** The upload controls are enabled once React has loaded in the browser. */
async function uploadReady(page: Page) {
  await expect(
    page.getByRole("button", { name: "Browse files" }),
  ).toBeEnabled();
}

async function upload(page: Page, files: Upload[], category?: string) {
  await uploadReady(page);
  if (category)
    await page.getByPlaceholder("Category (optional)").fill(category);
  await page.getByLabel("Choose files to upload").setInputFiles(files);
  const uploads = page.getByRole("list", { name: "Uploads" });
  for (const file of files)
    await expect(
      uploads
        .getByRole("listitem")
        .filter({ hasText: file.name })
        .getByLabel(/Uploaded|Failed/),
    ).toBeVisible({ timeout: 30_000 });
}

const documentsList = (page: Page) =>
  page.getByRole("region", { name: "Documents", exact: true });

test.describe("documents", () => {
  test("upload several files, see them listed, filter, search", async ({
    page,
  }) => {
    await register(page, uniqueEmail("d-owner"));
    const orgId = await createOrganization(page, "Docs Co");
    await openDocuments(page, orgId);
    await expect(page.getByText("Build your company's library")).toBeVisible();

    await upload(
      page,
      [
        {
          name: "Contract Atlas.pdf",
          mimeType: "application/pdf",
          buffer: PDF,
        },
        { name: "notes.txt", mimeType: "text/plain", buffer: TXT },
      ],
      "Contracts",
    );

    const list = documentsList(page);
    await expect(
      list.getByRole("link", { name: "Contract Atlas", exact: true }),
    ).toBeVisible();
    await expect(
      list.getByRole("link", { name: "notes", exact: true }),
    ).toBeVisible();
    await expect(page.getByText("2 documents")).toBeVisible();

    // Category chip + search (both in the URL)
    await page
      .getByRole("group", { name: "Categories" })
      .getByRole("button", { name: /Contracts/ })
      .click();
    await expect(page).toHaveURL(/category=Contracts/);
    await page.getByLabel("Search documents").fill("atlas");
    await expect(page).toHaveURL(/q=atlas/);
    await expect(
      list.getByRole("link", { name: "notes", exact: true }),
    ).toHaveCount(0);
    await expect(
      list.getByRole("link", { name: "Contract Atlas", exact: true }),
    ).toBeVisible();

    await page.getByLabel("Search documents").fill("nothing-matches-this");
    await expect(page.getByText("No matching documents")).toBeVisible();
  });

  test("bad files are refused with a clear reason", async ({ page }) => {
    await register(page, uniqueEmail("d-bad"));
    const orgId = await createOrganization(page, "Bad Files Co");
    await openDocuments(page, orgId);
    await uploadReady(page);

    await page.getByLabel("Choose files to upload").setInputFiles([
      {
        name: "app.exe",
        mimeType: "application/octet-stream",
        buffer: Buffer.from("MZ"),
      },
      {
        name: "fake.pdf",
        mimeType: "application/pdf",
        buffer: Buffer.from("MZ\x90 a program"),
      },
    ]);

    const uploads = page.getByRole("list", { name: "Uploads" });
    // .exe: refused instantly in the browser; fake.pdf: refused by the backend after checking its content.
    await expect(uploads.getByText("Unsupported type")).toBeVisible();
    await expect(
      uploads.getByText(/doesn't match its extension/),
    ).toBeVisible();
    await expect(documentsList(page)).toHaveCount(0);
  });

  test("a 12 MB file uploads intact (no 10 MB truncation) and downloads identical", async ({
    page,
  }) => {
    test.slow();
    await register(page, uniqueEmail("d-big"));
    const orgId = await createOrganization(page, "Big Files Co");
    await openDocuments(page, orgId);
    const big = Buffer.alloc(12 * 1024 * 1024, "a");
    big.write("start\n", 0);
    big.write("\nend", big.length - 4);

    await upload(page, [
      { name: "big.txt", mimeType: "text/plain", buffer: big },
    ]);
    await expect(
      documentsList(page).getByText(/big\.txt · 12 MB/),
    ).toBeVisible();

    const downloadPromise = page.waitForEvent("download");
    await documentsList(page)
      .getByRole("link", { name: "Download big" })
      .click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe("big.txt");
    const stream = await download.createReadStream();
    const chunks: Buffer[] = [];
    for await (const chunk of stream) chunks.push(chunk as Buffer);
    expect(Buffer.concat(chunks).equals(big)).toBe(true);
  });

  test("edit details, then delete (two-step)", async ({ page }) => {
    await register(page, uniqueEmail("d-edit"));
    const orgId = await createOrganization(page, "Edit Co");
    await openDocuments(page, orgId);
    await upload(page, [
      { name: "draft.pdf", mimeType: "application/pdf", buffer: PDF },
    ]);

    await page.getByRole("button", { name: "Actions for draft" }).click();
    await page.getByRole("button", { name: "Edit details" }).click();
    const dialog = page.getByRole("dialog", { name: "Edit document details" });
    await dialog.getByLabel("Title").fill("Final contract");
    await dialog.getByLabel("Category").fill("Legal");
    await dialog.getByLabel("Description").fill("Signed by both parties");
    await dialog.getByRole("button", { name: "Save" }).click();
    await expect(dialog).toBeHidden();

    const list = documentsList(page);
    await expect(
      list.getByRole("link", { name: "Final contract", exact: true }),
    ).toBeVisible();
    await expect(
      list.locator("p", { hasText: "Signed by both parties" }),
    ).toBeVisible();

    await page
      .getByRole("button", { name: "Actions for Final contract" })
      .click();
    await page.getByRole("button", { name: "Delete document" }).click();
    await page.getByRole("button", { name: "Click again to delete" }).click();
    await expect(page.getByText("Build your company's library")).toBeVisible();
  });

  test("employees upload and manage only their own documents", async ({
    page,
  }) => {
    test.slow();
    const employeeEmail = uniqueEmail("d-emp");
    await register(page, employeeEmail, "Emma Employee");
    await signOut(page);
    await register(page, uniqueEmail("d-boss"), "Olivia Owner");
    const orgId = await createOrganization(page, "Shared Docs Co");
    addMember(orgId, employeeEmail, "employee");
    await openDocuments(page, orgId);
    await upload(page, [
      { name: "owner-file.pdf", mimeType: "application/pdf", buffer: PDF },
    ]);
    await signOut(page);

    await page.goto("/login");
    await page.getByLabel("Work email").fill(employeeEmail);
    await page
      .getByLabel("Password", { exact: true })
      .fill("correct-horse-battery");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/dashboard/);
    await openDocuments(page, orgId);
    await upload(page, [
      { name: "my-notes.txt", mimeType: "text/plain", buffer: TXT },
    ]);

    await expect(
      page.getByRole("button", { name: "Actions for my-notes" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Actions for owner-file" }),
    ).toHaveCount(0);
    await expect(
      documentsList(page).getByRole("link", { name: "Download owner-file" }),
    ).toBeVisible();
  });

  test("other organizations can't download, and cross-site uploads are refused", async ({
    page,
  }) => {
    await register(page, uniqueEmail("d-a"));
    const orgId = await createOrganization(page, "Private Docs Co");
    await openDocuments(page, orgId);
    await upload(page, [
      { name: "secret.pdf", mimeType: "application/pdf", buffer: PDF },
    ]);
    const href = await documentsList(page)
      .getByRole("link", { name: "Download secret" })
      .getAttribute("href");

    // Upload request pretending to come from another website → refused by our route.
    const forged = await page.request.post(
      `/api/organizations/${orgId}/documents`,
      {
        headers: { Origin: "https://evil.example" },
        multipart: {
          file: { name: "x.pdf", mimeType: "application/pdf", buffer: PDF },
        },
      },
    );
    expect(forged.status()).toBe(403);

    await signOut(page);
    await register(page, uniqueEmail("d-b"));
    await page.goto(href!);
    await expect(page).toHaveURL(
      /error=download|\/organizations\/[^/]+\/documents/,
    );
    await expect(
      page.getByRole("heading", { name: "Organization not found" }),
    ).toBeVisible();
  });
});
