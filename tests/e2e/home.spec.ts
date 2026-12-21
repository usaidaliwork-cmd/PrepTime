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

test("the quick quiz on the home page checks each answer and gives a score", async ({ page }) => {
  await page.goto("/");
  const quiz = page.getByRole("region", { name: "Quick quiz" });
  for (let i = 0; i < 5; i++) {
    await quiz.getByRole("button").first().click();
    await expect(quiz.getByText(/^(Correct!|Not quite\.)/)).toBeVisible();
    await expect(quiz.getByRole("button", { name: /\(correct answer\)/ })).toHaveCount(1);
    await quiz.getByRole("button", { name: /Next question|See my score/ }).click();
  }
  await expect(quiz.getByTestId("quiz-score")).toHaveText(/^[0-5]\/5$/);
  await quiz.getByRole("link", { name: "Try 10 timed questions" }).click();
  await expect(page).toHaveURL(/\/try$/);
});

test("starting a book download offers a next step", async ({ page }) => {
  await page.goto("/books");
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: /^Download NET Engineering: 7,000\+ Practice MCQs/ }).click();
  await (await download).cancel();
  await expect(page.getByText("Your question book is downloading.")).toBeVisible();
  await expect(page.getByRole("main").getByRole("link", { name: "Try 10 questions" })).toBeVisible();
});
