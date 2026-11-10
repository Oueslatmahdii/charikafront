import { expect, test } from "./fixtures";

import {
  PASSWORD,
  createResetToken,
  login,
  register,
  signOut,
  uniqueEmail,
} from "./helpers";

test.describe("registration", () => {
  test("register → signed in on the dashboard with a welcome", async ({
    page,
  }) => {
    const email = uniqueEmail("register");
    await register(page, email);

    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Amira",
    );
    await expect(page.getByText("Welcome to CharikaIA")).toBeVisible();
    await expect(
      page.getByRole("complementary").getByText(email),
    ).toBeVisible(); // sidebar user card
  });

  test("shows field errors for invalid input", async ({ page }) => {
    await page.goto("/register");
    await page.getByLabel("Full name").fill("A");
    await page.getByLabel("Work email").fill("not-an-email");
    await page.getByLabel("Password", { exact: true }).fill("short");
    await page.getByRole("button", { name: "Create account" }).click();

    await expect(page.getByText("Enter a valid email address.")).toBeVisible();
    await expect(page.getByText("Use at least 8 characters.")).toBeVisible();
    await expect(page.getByLabel("Full name")).toHaveValue("A"); // values kept
  });

  test("duplicate email is reported on the email field", async ({ page }) => {
    const email = uniqueEmail("dup");
    await register(page, email);
    await signOut(page);

    await page.goto("/register");
    await page.getByLabel("Full name").fill("Someone Else");
    await page.getByLabel("Work email").fill(email);
    await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
    await page.getByRole("button", { name: "Create account" }).click();

    await expect(
      page.getByText("An account with this email already exists."),
    ).toBeVisible();
  });
});

test.describe("sign in and out", () => {
  test("wrong password shows a generic error; right password signs in", async ({
    page,
  }) => {
    const email = uniqueEmail("login");
    await register(page, email);
    await signOut(page);

    await login(page, email, "wrong-password");
    await expect(
      page.getByRole("alert").filter({ hasText: "don't match" }),
    ).toBeVisible();

    await login(page, email);
    await expect(page).toHaveURL(/\/dashboard$/);
  });

  test("protected pages redirect to login, then back after signing in", async ({
    page,
  }) => {
    const email = uniqueEmail("next");
    await register(page, email);
    await signOut(page);

    await page.goto("/account");
    await expect(page).toHaveURL(/\/login\?next=%2Faccount/);
    await expect(page.getByText("Sign in to continue.")).toBeVisible();

    await page.getByLabel("Work email").fill(email);
    await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/account$/);
  });

  test("?next cannot redirect to another website (open redirect)", async ({
    page,
  }) => {
    const email = uniqueEmail("openredirect");
    await register(page, email);
    await signOut(page);

    await page.goto("/login?next=https://evil.example.com");
    await page.getByLabel("Work email").fill(email);
    await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL("http://localhost:3000/dashboard");
  });

  test("signed-in users skip the login page", async ({ page }) => {
    await register(page, uniqueEmail("guestonly"));
    await page.goto("/login");
    await expect(page).toHaveURL(/\/dashboard$/);
  });

  test("sign out ends the session", async ({ page }) => {
    await register(page, uniqueEmail("logout"));
    await signOut(page);

    await expect(page.getByText("You've been signed out")).toBeVisible();
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/);
  });

  test("5 wrong passwords lock the account with a countdown", async ({
    page,
  }) => {
    const email = uniqueEmail("lockout");
    await register(page, email);
    await signOut(page);

    for (let i = 0; i < 5; i++) {
      await login(page, email, `wrong-${i}`);
      await expect(
        page.getByRole("alert").filter({ hasText: "don't match" }),
      ).toBeVisible();
    }
    await login(page, email); // correct password, but locked
    await expect(page.getByText(/Too many failed attempts/)).toBeVisible();
    await expect(page.getByText(/1[45] min/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Sign in" })).toBeDisabled();
  });
});

test.describe("session security", () => {
  test("tokens are httpOnly cookies that page JavaScript cannot read", async ({
    page,
    context,
  }) => {
    await register(page, uniqueEmail("cookies"));

    const cookies = await context.cookies();
    const access = cookies.find((c) => c.name === "charika_at");
    const refresh = cookies.find((c) => c.name === "charika_rt");
    expect(access?.httpOnly).toBe(true);
    expect(refresh?.httpOnly).toBe(true);
    expect(access?.sameSite).toBe("Lax");

    const visibleToScripts = await page.evaluate(() => document.cookie);
    expect(visibleToScripts).not.toContain("charika_");
  });

  test("an expired access token is refreshed transparently", async ({
    page,
    context,
  }) => {
    await register(page, uniqueEmail("refresh"));
    const before = (await context.cookies()).find(
      (c) => c.name === "charika_rt",
    )?.value;

    // Simulate the 15-minute expiry: drop the access-token cookie.
    await context.clearCookies({ name: "charika_at" });
    await page.goto("/account");

    await expect(page).toHaveURL(/\/account$/);
    await expect(
      page.getByRole("heading", { name: "Your account" }),
    ).toBeVisible();
    const after = await context.cookies();
    expect(after.find((c) => c.name === "charika_at")).toBeDefined();
    expect(after.find((c) => c.name === "charika_rt")?.value).not.toBe(before); // rotated
  });

  test("a revoked session sends the user back to login", async ({
    page,
    context,
  }) => {
    await register(page, uniqueEmail("revoked"));
    // Replace both cookies with garbage: the backend rejects them.
    await context.addCookies([
      {
        name: "charika_at",
        value: "garbage",
        domain: "localhost",
        path: "/",
        httpOnly: true,
      },
      {
        name: "charika_rt",
        value: "garbage",
        domain: "localhost",
        path: "/",
        httpOnly: true,
      },
    ]);
    await page.goto("/dashboard");

    await expect(page).toHaveURL(/\/login\?expired=1/);
    await expect(page.getByText("Your session has ended")).toBeVisible();
  });
});

test.describe("account", () => {
  test("update profile name", async ({ page }) => {
    await register(page, uniqueEmail("profile"));
    await page.goto("/account");

    await page.getByLabel("Full name").fill("  Amira Trabelsi ");
    await page.getByRole("button", { name: "Save changes" }).click();

    await expect(page.getByText("Profile updated.")).toBeVisible();
    await expect(
      page.getByRole("complementary").getByText("Amira Trabelsi"),
    ).toBeVisible(); // sidebar refreshed
  });

  test("change password: wrong current, then success, then sign in with the new one", async ({
    page,
  }) => {
    const email = uniqueEmail("chpw");
    await register(page, email);
    await page.goto("/account");

    await page.getByLabel("Current password").fill("not-my-password");
    await page
      .getByLabel("New password", { exact: true })
      .fill("a-brand-new-passphrase");
    await page
      .getByLabel("Confirm new password")
      .fill("a-brand-new-passphrase");
    await page.getByRole("button", { name: "Update password" }).click();
    await expect(
      page.getByText("Your current password is incorrect."),
    ).toBeVisible();

    await page.getByLabel("Current password").fill(PASSWORD);
    await page.getByRole("button", { name: "Update password" }).click();
    await expect(page.getByText("Password changed.")).toBeVisible();
    await expect(page.getByLabel("Current password")).toHaveValue(""); // form cleared

    // Still signed in on this device.
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/dashboard$/);

    await signOut(page);
    await login(page, email, "a-brand-new-passphrase");
    await expect(page).toHaveURL(/\/dashboard$/);
  });

  test("password confirmation must match", async ({ page }) => {
    await register(page, uniqueEmail("confirm"));
    await page.goto("/account");

    await page.getByLabel("Current password").fill(PASSWORD);
    await page
      .getByLabel("New password", { exact: true })
      .fill("a-brand-new-passphrase");
    await page
      .getByLabel("Confirm new password")
      .fill("something-else-entirely");
    await page.getByRole("button", { name: "Update password" }).click();

    await expect(page.getByText("Passwords don't match.")).toBeVisible();
  });
});

test.describe("password recovery", () => {
  test("forgot password always shows the same confirmation", async ({
    page,
  }) => {
    await page.goto("/forgot-password");
    await page.getByLabel("Work email").fill(uniqueEmail("nobody"));
    await page.getByRole("button", { name: "Send reset link" }).click();

    await expect(
      page.getByRole("heading", { name: "Check your inbox" }),
    ).toBeVisible();
  });

  test("reset password with a valid link, then sign in", async ({ page }) => {
    const email = uniqueEmail("reset");
    await register(page, email);
    await signOut(page);

    const token = createResetToken(email);
    await page.goto(`/reset-password?token=${token}`);
    await page
      .getByLabel("New password", { exact: true })
      .fill("reset-passphrase-123");
    await page.getByLabel("Confirm new password").fill("reset-passphrase-123");
    await page.getByRole("button", { name: "Set new password" }).click();

    await expect(page).toHaveURL(/\/login\?reset=1/);
    await expect(page.getByText("Your password has been reset")).toBeVisible();
    await login(page, email, "reset-passphrase-123");
    await expect(page).toHaveURL(/\/dashboard$/);

    // The same link can't be used twice.
    await signOut(page);
    await page.goto(`/reset-password?token=${token}`);
    await page
      .getByLabel("New password", { exact: true })
      .fill("another-passphrase-456");
    await page
      .getByLabel("Confirm new password")
      .fill("another-passphrase-456");
    await page.getByRole("button", { name: "Set new password" }).click();
    await expect(page.getByText(/invalid or has expired/)).toBeVisible();
  });

  test("a reset link without a token explains what to do", async ({ page }) => {
    await page.goto("/reset-password");
    await expect(page.getByText("This link is incomplete")).toBeVisible();
  });
});
