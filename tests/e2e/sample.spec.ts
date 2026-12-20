import { expect, test } from "@playwright/test";

/* The public "Try 10 NET questions" page: no account needed. */

test("a visitor can try ten questions and see the score and solutions", async ({ page }) => {
  const bodies: string[] = [];
  page.on("response", async (r) => {
    if (r.url().startsWith(new URL(page.url()).origin)) bodies.push(await r.text().catch(() => ""));
  });
  await page.goto("/");
  await page.getByRole("link", { name: "Try 10 NET questions" }).click();
  await expect(page).toHaveURL(/\/try$/);

  // right, skipped, wrong, then the first option for the rest
  await expect(page.getByText("Question 1 of 10")).toBeVisible();
  await page.getByRole("radio").nth(0).check();
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "Skip" }).click();
  for (let n = 3; n <= 10; n++) {
    await expect(page.getByText(`Question ${n} of 10`)).toBeVisible();
    await page.getByRole("radio").nth(0).check();
    if (n < 10) await page.getByRole("button", { name: "Next" }).click();
  }

  // going back keeps the answer
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.getByRole("radio").nth(0)).toBeChecked();
  await page.getByRole("button", { name: "Next" }).click();

  // no solution has reached the browser yet
  expect(bodies.join("")).not.toContain("inverse square of the distance");

  await page.getByRole("button", { name: "See my score" }).click();
  await expect(page.getByTestId("sample-score")).toHaveText("4/10");
  await expect(page.getByTestId("sample-review")).toHaveCount(10);
  await expect(page.getByText("inverse square of the distance")).toBeVisible();
  await expect(page.getByRole("link", { name: "Create a free account" }).first()).toHaveAttribute("href", "/signup");
});
