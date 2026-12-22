import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";
import { randomBytes, randomUUID } from "node:crypto";

/*
 * Header navigation: on phones the links that do not fit live in a menu, so every
 * page (Settings especially) stays reachable. A throwaway student is created, used and deleted.
 */

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
const configured = url.startsWith("https://") && !url.includes("your-project-ref") && serviceKey.length > 20;
const admin = () => createClient(url, serviceKey, { auth: { persistSession: false } });

test("logged out: the menu (phones) or the header (desktop) links to the books", async ({ page, isMobile }) => {
  await page.goto("/");
  if (isMobile) {
    await page.getByRole("button", { name: "Open menu" }).click();
    const menu = page.getByRole("navigation", { name: "Menu" });
    await expect(menu.getByRole("link", { name: "About" })).toBeVisible();
    await menu.getByRole("link", { name: "Books" }).click();
    await expect(page).toHaveURL(/\/books$/);
    await expect(page.getByRole("navigation", { name: "Menu" })).toBeHidden(); // closes after following a link
  } else {
    await expect(page.getByRole("button", { name: "Open menu" })).toBeHidden();
    await page.getByRole("banner").getByRole("link", { name: "Books" }).click();
    await expect(page).toHaveURL(/\/books$/);
  }
  const downloads = page.getByRole("link", { name: /^Download / });
  await expect(downloads).toHaveCount(2);
  for (const link of await downloads.all()) {
    const file = await page.request.head((await link.getAttribute("href"))!);
    expect(file.status()).toBe(200);
    expect(file.headers()["content-type"]).toContain("application/pdf");
  }
});

test("old study guide links open the books page", async ({ page }) => {
  for (const old of ["/study-guide", "/downloads/preptime-formula-guide.pdf"]) {
    await page.goto(old);
    await expect(page).toHaveURL(/\/books$/);
  }
});

test("the home page advertises the books", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Get the free books" }).click();
  await expect(page).toHaveURL(/\/books$/);
});

test.describe("logged in", () => {
  test.skip(!configured, "needs .env.local");
  let userId = "";
  let email = "";
  let password = "";

  test.beforeEach(async () => {
    email = `e2e-nav-${randomUUID().slice(0, 8)}@example.com`;
    password = `Pw${randomBytes(9).toString("base64url")}1`;
    const { data, error } = await admin().auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: "Nav Tester" } });
    if (error) throw error;
    userId = data.user.id;
  });

  test.afterEach(async () => {
    if (userId) await admin().auth.admin.deleteUser(userId);
  });

  test("every page is reachable from the header, and log out works", async ({ page, isMobile }, info) => {
    await page.goto("/login?next=%2Fdashboard");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page).toHaveURL(/\/dashboard$/);

    const header = page.getByRole("banner");
    const tabs = page.getByRole("navigation", { name: "Main pages" });
    if (isMobile) {
      // the tab bar at the bottom shows where you are and moves between the main pages
      await expect(tabs.getByRole("link", { name: "Home" })).toHaveAttribute("aria-current", "page");
      await tabs.getByRole("link", { name: "Tests" }).click();
      await expect(page).toHaveURL(/\/tests$/);
      await expect(tabs.getByRole("link", { name: "Tests" })).toHaveAttribute("aria-current", "page");
      await tabs.getByRole("link", { name: "Home" }).click();
      await expect(page).toHaveURL(/\/dashboard$/);

      await header.getByRole("button", { name: "Open menu" }).click();
      const menu = page.getByRole("navigation", { name: "Menu" });
      for (const name of ["Dashboard", "Tests", "Progress", "History", "Books", "Aggregate calculator", "Settings"]) {
        await expect(menu.getByRole("link", { name })).toBeVisible();
      }
      await expect(menu.getByRole("link", { name: "Admin" })).toHaveCount(0); // students only
      await expect(menu.getByRole("link", { name: "Dashboard" })).toHaveAttribute("aria-current", "page");
      await page.screenshot({ path: info.outputPath("menu-open.png") });

      // Escape closes it; a link opens the page and closes it
      await page.keyboard.press("Escape");
      await expect(menu).toBeHidden();
      await header.getByRole("button", { name: "Open menu" }).click();
      await page.getByRole("navigation", { name: "Menu" }).getByRole("link", { name: "Settings" }).click();
      await expect(page).toHaveURL(/\/settings$/);
      await expect(page.getByRole("navigation", { name: "Menu" })).toBeHidden();

      await header.getByRole("button", { name: "Open menu" }).click();
    } else {
      await expect(tabs).toBeHidden();
      await expect(header.getByRole("button", { name: "Open menu" })).toBeHidden();
      await header.getByRole("link", { name: "Settings" }).click();
      await expect(page).toHaveURL(/\/settings$/);
    }

    await page.getByRole("button", { name: "Log out" }).click();
    await expect(page).toHaveURL(/\/$/);
  });
});
