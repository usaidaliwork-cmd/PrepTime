import { expect, test } from "@playwright/test";

test("home page shows the main call to action", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Practise for NET");
  await expect(page.getByRole("link", { name: "Try 10 NET questions" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Create a free account" })).toBeVisible();
  await expect(page.getByText("not affiliated with NUST")).toBeVisible();
});

test("security headers are sent", async ({ request }) => {
  const res = await request.get("/");
  expect(res.headers()["x-frame-options"]).toBe("DENY");
  expect(res.headers()["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(res.headers()["x-content-type-options"]).toBe("nosniff");
  expect(res.headers()["x-powered-by"]).toBeUndefined();
});
