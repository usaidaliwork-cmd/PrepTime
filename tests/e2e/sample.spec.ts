import { expect, test } from "@playwright/test";

/* The public "Try 10 NET questions" page: no account needed. */

test("a visitor can try ten questions on the exam screen and see the score and solutions", async ({ page, isMobile }) => {
  const bodies: string[] = [];
  page.on("response", async (r) => {
    if (r.url().startsWith(new URL(page.url()).origin)) bodies.push(await r.text().catch(() => ""));
  });
  await page.goto("/");
  await page.getByRole("link", { name: "Try 10 NET questions" }).click();
  await expect(page).toHaveURL(/\/try$/);

  const exam = page.getByTestId("exam-screen");
  const number = page.getByTestId("question-number");
  const option = (i: number) => page.getByTestId("options").getByRole("radio").nth(i);
  const save = exam.getByRole("button", { name: isMobile ? /^Save/ : "Save", exact: !isMobile });
  await expect(exam).toBeVisible();
  await expect(page.getByTestId(isMobile ? "timer-mobile" : "timer")).toContainText("9 min");
  await expect(page.getByTestId("section-name")).toHaveText("Mathematics");

  // the first option everywhere, except one skipped question (Maths 3)
  const places = [1, 2, 3, 4, 5].map((n) => `${n} of 5`).concat(["1 of 3", "2 of 3", "3 of 3", "1 of 2", "2 of 2"]);
  for (const [i, place] of places.entries()) {
    await expect(number).toContainText(place);
    if (i !== 2) await option(0).check();
    await save.click();
  }

  // after the last question the finish box opens by itself
  const dialog = page.getByRole("dialog", { name: "Finish your test?" });
  await expect(dialog).toContainText("You have 1 unanswered question(s)");

  // no solution has reached the browser yet
  expect(bodies.join("")).not.toContain("inverse square of the distance");

  await dialog.getByRole("button", { name: "Yes, finish test" }).click();
  await expect(page.getByTestId("sample-score")).toHaveText("4/10");
  const share = page.getByRole("link", { name: "Challenge a friend" });
  await expect(share).toHaveAttribute("href", /^https:\/\/wa\.me\/\?text=I%20got%204%2F10%20/);
  await expect(share).toHaveAttribute("target", "_blank");
  await expect(exam).toBeHidden();
  await expect(page.getByTestId("sample-review")).toHaveCount(10);
  await expect(page.getByText("○ Not answered")).toHaveCount(1);
  await expect(page.getByText("inverse square of the distance")).toBeVisible();
  await expect(page.getByRole("link", { name: "Create a free account" }).first()).toHaveAttribute("href", "/signup");

  // starting again gives a clean test with a full timer
  await page.getByRole("button", { name: "Try these again" }).click();
  await expect(number).toContainText("1 of 5");
  await expect(option(0)).not.toBeChecked();
});

test("the sample finishes by itself when time runs out", async ({ page }) => {
  await page.clock.install();
  await page.goto("/try");
  await page.getByTestId("options").getByRole("radio").nth(0).check();
  await page.clock.runFor(10 * 60_000);
  await expect(page.getByTestId("sample-score")).toHaveText("1/10");
});
