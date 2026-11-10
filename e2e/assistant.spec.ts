/**
 * The assistant end to end with REAL models: needs the backend stack running
 * (docker compose up -d: db, redis, worker) and Ollama with bge-m3 + qwen2.5:3b.
 */
import { expect, test } from "./fixtures";

import {
  createOrganization,
  register,
  sampleFile,
  uniqueEmail,
} from "./helpers";

test("ask a question → streamed answer with a clickable page citation", async ({
  page,
}) => {
  test.setTimeout(240_000);
  await register(page, uniqueEmail("a-chat"));
  const orgId = await createOrganization(page, "Assistant Co");

  // A processed document to ask about.
  await page.goto(`/organizations/${orgId}/documents`);
  await expect(
    page.getByRole("button", { name: "Browse files" }),
  ).toBeEnabled();
  await page.getByLabel("Choose files to upload").setInputFiles([
    {
      name: "Nova contract.pdf",
      mimeType: "application/pdf",
      buffer: sampleFile("text_pdf"),
    },
  ]);
  await expect(page.getByText("Ready · 2 pages")).toBeVisible({
    timeout: 90_000,
  });

  // Ask in the Assistant tab.
  await page.getByRole("link", { name: "Assistant", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Ask your documents" }),
  ).toBeVisible();
  await page
    .getByRole("textbox", { name: "Your question" })
    .fill("When are invoices due?");
  await page.getByRole("button", { name: "Send", exact: true }).click();

  // The answer streams in, then is saved with its sources.
  const sources = page.getByRole("list", { name: "Sources" });
  await expect(sources).toBeVisible({ timeout: 120_000 });
  await expect(
    page
      .getByText(/30 days/i)
      .filter({ visible: true })
      .first(),
  ).toBeVisible();
  await expect(page).toHaveURL(
    new RegExp(`/organizations/${orgId}/assistant/[0-9a-f-]{36}$`),
  );
  await expect(
    sources.getByRole("link", { name: /Nova contract — page 2/ }),
  ).toBeVisible();

  // The conversation is listed, named after the question.
  await expect(
    page
      .getByRole("navigation", { name: "Conversations" })
      .getByText("When are invoices due?"),
  ).toBeVisible();

  // A follow-up keeps the context.
  await page
    .getByRole("textbox", { name: "Your question" })
    .fill("And what is the contract about?");
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(page.getByRole("list", { name: "Sources" })).toHaveCount(2, {
    timeout: 120_000,
  });

  // Rename, then open the cited page.
  await page.getByRole("button", { name: "Rename conversation" }).click();
  const dialog = page.getByRole("dialog", { name: "Rename conversation" });
  await dialog
    .getByRole("textbox", { name: "Title" })
    .fill("Nova payment terms");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(
    page.getByRole("heading", { name: "Nova payment terms" }),
  ).toBeVisible();

  await sources.first().getByRole("link").first().click();
  await expect(page).toHaveURL(/\/documents\/[0-9a-f-]{36}#page-\d/);
  await expect(
    page.getByRole("heading", { name: "Extracted text" }),
  ).toBeVisible();

  // Delete the conversation (two-step).
  await page.goBack();
  await page.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("button", { name: "Click again to delete" }).click();
  await expect(page).toHaveURL(
    new RegExp(`/organizations/${orgId}/assistant$`),
  );
  await expect(
    page
      .getByRole("navigation", { name: "Conversations" })
      .getByRole("link", { name: "Nova payment terms" }),
  ).toHaveCount(0);
});

test("a question with no answer in the documents says so", async ({ page }) => {
  test.setTimeout(120_000);
  await register(page, uniqueEmail("a-none"));
  const orgId = await createOrganization(page, "Empty Co");
  await page.goto(`/organizations/${orgId}/assistant`);
  await expect(page.getByText("No processed documents yet")).toBeVisible();

  await page
    .getByRole("textbox", { name: "Your question" })
    .fill("Quel est le chiffre d'affaires 2025 ?");
  await page.getByRole("button", { name: "Send", exact: true }).click();

  await expect(
    page
      .getByText("Je n'ai pas trouvé cette information")
      .filter({ visible: true }),
  ).toBeVisible({ timeout: 60_000 });
  await expect(page.getByRole("list", { name: "Sources" })).toHaveCount(0);
});
