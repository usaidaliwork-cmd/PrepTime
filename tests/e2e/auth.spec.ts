import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";
import { randomBytes, randomUUID } from "node:crypto";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
const configured = url.startsWith("https://") && !url.includes("your-project-ref") && serviceKey.length > 20;
const admin = () => createClient(url, serviceKey, { auth: { persistSession: false } });

test.describe("auth pages", () => {
  test("protected pages send logged-out visitors to log in, and back afterwards", async ({ page }) => {
    await page.goto("/settings");
    await expect(page).toHaveURL(/\/login\?next=%2Fsettings$/);
    await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
  });

  test("sign-up form explains problems before contacting the server", async ({ page }) => {
    await page.goto("/signup");
    await page.getByLabel("Full name").fill("A");
    await page.getByLabel("Email").fill("not-an-email");
    await page.getByLabel("Password", { exact: true }).fill("short");
    await page.getByLabel("Confirm password").fill("other");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByText("Enter a valid email address.")).toBeVisible();
    await expect(page.getByText("Use at least 8 characters.")).toBeVisible();
    await expect(page.getByLabel("Email")).toHaveValue("not-an-email");
  });

  test("wrong password shows a general message (does not reveal if the email exists)", async ({ page }) => {
    test.skip(!configured, "needs .env.local");
    await page.goto("/login");
    await page.getByLabel("Email").fill(`nobody-${randomUUID().slice(0, 8)}@example.com`);
    await page.getByLabel("Password").fill("wrongpass1");
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page.getByText("Email or password is incorrect.")).toBeVisible();
  });

  test("a link with an outside address never redirects off the site", async ({ page }) => {
    await page.goto("/auth/callback?code=fake&next=https://evil.example");
    await expect(page).toHaveURL(/\/auth\/error/);
  });
});

test.describe("account lifecycle", () => {
  test.skip(!configured, "needs .env.local");

  // cleanup in afterEach also runs when the test is cut off by its time limit
  let userId = "";
  test.afterEach(async () => {
    if (userId) await admin().auth.admin.deleteUser(userId).catch(() => {});
    userId = "";
  });

  test("log in, change name, log out, log in again, delete account", async ({ page }) => {
    test.slow(); // many logins over the network
    const email = `e2e-${randomUUID().slice(0, 8)}@example.com`;
    const password = `Pw${randomBytes(9).toString("base64url")}1`;
    const { data, error } = await admin().auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: "Test Student" },
    });
    if (error) throw error;
    userId = data.user.id;

    try {
      // Log in, landing on the page we originally asked for
      await page.goto("/settings");
      await page.getByLabel("Email").fill(email);
      await page.getByLabel("Password").fill(password);
      await page.getByRole("button", { name: "Log in" }).click();
      await expect(page).toHaveURL(/\/settings$/);
      await expect(page.getByText(`Signed in as ${email}`)).toBeVisible();

      // Change name
      await page.getByLabel("Full name").fill("Renamed Student");
      await page.getByRole("button", { name: "Save name" }).click();
      await expect(page.getByText("Saved.")).toBeVisible();
      await page.goto("/dashboard");
      await expect(page.getByRole("heading", { name: "Welcome, Renamed" })).toBeVisible();

      // A student cannot open the admin area
      const adminRes = await page.goto("/admin");
      expect(adminRes?.status()).toBe(404);

      // Logged-in users skip the login page
      await page.goto("/login");
      await expect(page).toHaveURL(/\/dashboard$/);

      // Log out (inside the menu on phones), then the dashboard is locked again
      const menu = page.getByRole("button", { name: "Open menu" });
      if (await menu.isVisible()) await menu.click();
      await page.getByRole("button", { name: "Log out" }).click();
      await expect(page).toHaveURL(/\/$/);
      await page.goto("/dashboard");
      await expect(page).toHaveURL(/\/login/);

      // Log in again and delete the account
      await page.getByLabel("Email").fill(email);
      await page.getByLabel("Password").fill(password);
      await page.getByRole("button", { name: "Log in" }).click();
      await expect(page).toHaveURL(/\/dashboard$/);
      await page.goto("/settings");
      await page.getByLabel("Type DELETE to confirm").fill("delete");
      await page.getByRole("button", { name: "Delete my account" }).click();
      await expect(page.getByText("Type DELETE (in capitals) to confirm.")).toBeVisible();
      await page.getByLabel("Type DELETE to confirm").fill("DELETE");
      await page.getByRole("button", { name: "Delete my account" }).click();
      await expect(page.getByText("Your account and all your data have been deleted.")).toBeVisible();

      const { data: after } = await admin().auth.admin.getUserById(userId);
      expect(after.user).toBeNull();
    } finally {
      await admin().auth.admin.deleteUser(userId).catch(() => {});
    }
  });
});
