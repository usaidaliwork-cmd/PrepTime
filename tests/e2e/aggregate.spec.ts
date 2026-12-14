import { expect, test } from "@playwright/test";

/* The public NUST aggregate calculator: no account needed. */

test("aggregate calculator: aggregate, NET needed, eligibility", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /NUST aggregate calculator/ }).click();
  await expect(page).toHaveURL(/\/aggregate-calculator$/);
  await expect(page.getByRole("heading", { name: "NUST aggregate calculator" })).toBeVisible();

  const marks = page.getByLabel("Marks obtained");
  await marks.nth(0).fill("990"); // Matric 90%
  await marks.nth(1).fill("935"); // FSc 85%

  // NET not taken yet: the score needed for 75% (default target)
  await expect(page.getByText(/You need about/)).toContainText("142/200");
  await page.getByRole("button", { name: "80%" }).click();
  await expect(page.getByText(/You need about/)).toContainText("156/200");

  // with a NET score: the aggregate and its parts
  await page.getByLabel(/NET score/).fill("150");
  await expect(page.getByText("78.00%", { exact: true })).toBeVisible();
  await expect(page.getByText("56.25 / 75")).toBeVisible();

  // below the 60% minimum
  await marks.nth(0).fill("600");
  await expect(page.getByRole("alert").filter({ hasText: "at least 60% in Matric" })).toBeVisible();

  // impossible input
  await page.getByLabel(/NET score/).fill("250");
  await expect(page.getByText("Enter a score from 0 to 200.")).toBeVisible();
});
