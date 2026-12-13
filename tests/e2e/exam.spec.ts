import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";
import { randomBytes, randomUUID } from "node:crypto";

/*
 * Taking a test from start to finish in a real browser, on a phone-sized and
 * a desktop screen, against the real Supabase project and question bank.
 */

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
const configured = url.startsWith("https://") && !url.includes("your-project-ref") && serviceKey.length > 20;
const admin = () => createClient(url, serviceKey, { auth: { persistSession: false } });

test.describe("taking a test", () => {
  test.skip(!configured, "needs .env.local");
  let userId = "";
  let email = "";
  let password = "";

  test.beforeEach(async () => {
    email = `e2e-exam-${randomUUID().slice(0, 8)}@example.com`;
    password = `Pw${randomBytes(9).toString("base64url")}1`;
    const { data, error } = await admin().auth.admin.createUser({ email, password, email_confirm: true });
    if (error) throw error;
    userId = data.user.id;
  });

  test.afterEach(async () => {
    if (userId) await admin().auth.admin.deleteUser(userId); // removes their attempts too
  });

  async function logIn(page: Page, next = "/tests") {
    await page.goto(`/login?next=${encodeURIComponent(next)}`);
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page).toHaveURL(new RegExp(`${next}$`));
  }

  async function startPractice(page: Page, count: string) {
    await page.getByLabel(/Number of questions/).fill(count);
    await page.getByRole("button", { name: "Start practice" }).click();
    await expect(page).toHaveURL(/\/tests\/attempt\/[0-9a-f-]{36}$/);
    await expect(page.getByTestId("exam-screen")).toBeVisible();
    return page.url().split("/").pop()!;
  }

  const option = (page: Page, i: number) => page.getByTestId("options").locator("label").nth(i);

  test("practice test: answer, autosave, offline, resume, review, finish", async ({ page, context }, info) => {
    // Everything the browser receives for the exam page, to check that no answers are in it.
    const bodies: string[] = [];
    page.on("response", async (res) => {
      if (res.url().includes("/tests/attempt/") || res.url().includes("/api/attempts/")) {
        bodies.push(await res.text().catch(() => ""));
      }
    });

    await logIn(page);
    const attemptId = await startPractice(page, "5");

    await expect(page.getByTestId("question-number")).toHaveText("Question No : 1 of 5");
    await expect(page.getByTestId("section-name")).toHaveText("Mathematics");
    // maths rendered: no raw $...$ left (a few questions have no maths at all)
    await expect(page.getByTestId("question-text")).not.toContainText("$");
    await expect(page.getByTestId("options")).not.toContainText("$");
    await page.screenshot({ path: `test-results/exam-${info.project.name}.png`, fullPage: false });

    // answer question 1: saved in the background
    await option(page, 1).click();
    await expect(page.getByTestId("save-status").first()).toContainText("All answers saved");
    await expect.poll(async () => {
      const { data } = await admin().from("responses").select("selected_option").eq("attempt_id", attemptId);
      return data?.length;
    }).toBe(1);

    // Save moves on; mark question 2 for review
    await page.getByRole("button", { name: /^Save/ }).click();
    await expect(page.getByTestId("question-number")).toHaveText("Question No : 2 of 5");
    await page.getByLabel("Mark for review").check();

    // offline: the answer is kept and sent when the connection returns
    await context.setOffline(true);
    await option(page, 3).click();
    await expect(page.getByTestId("save-status").first()).toContainText("Offline");
    await context.setOffline(false);
    await expect(page.getByTestId("save-status").first()).toContainText("All answers saved", { timeout: 15_000 });

    // leave and come back: everything is still there
    await page.reload();
    await expect(page.getByTestId("exam-screen")).toBeVisible();
    await page.getByRole("button", { name: "Review" }).click();
    const dialog = page.getByRole("dialog", { name: "Review" });
    await expect(dialog.getByRole("button", { name: "Question 1, answered", exact: true })).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Question 2, answered and marked for review" })).toBeVisible();
    await dialog.getByRole("button", { name: /^Question 4,/ }).click();
    await expect(page.getByTestId("question-number")).toHaveText("Question No : 4 of 5");

    if (info.project.name === "desktop") {
      await page.keyboard.press("3"); // keys 1–4 choose an option
      await expect(option(page, 2).locator("input")).toBeChecked();
      await page.keyboard.press("ArrowLeft");
      await expect(page.getByTestId("question-number")).toHaveText("Question No : 3 of 5");
    }

    // finish: confirmation with counts, then the result
    await page.getByRole("button", { name: /Click here to FINISH/ }).click();
    const finish = page.getByRole("dialog", { name: "Finish your test?" });
    await expect(finish.getByRole("alert")).toContainText("unanswered");
    await finish.getByRole("button", { name: "Yes, finish test" }).click();
    await expect(page).toHaveURL(new RegExp(`/results/${attemptId}$`), { timeout: 15_000 }); // submitting grades on the server
    await expect(page.getByTestId("score")).toContainText("/ 5");

    const { data: attempt } = await admin().from("attempts").select("status, result_summary").eq("id", attemptId).single();
    expect(attempt!.status).toBe("submitted");
    expect(attempt!.result_summary.unanswered).toBe(info.project.name === "desktop" ? 2 : 3);

    // a finished test cannot be reopened
    await page.goto(`/tests/attempt/${attemptId}`);
    await expect(page).toHaveURL(new RegExp(`/results/${attemptId}$`));

    // nothing the browser received during the test contained answer keys or solutions
    const all = bodies.join("\n");
    expect(all).not.toMatch(/"(correct_option|solution)"\s*:/);
  });

  test("the test finishes by itself when time runs out", async ({ page }) => {
    await logIn(page);
    const attemptId = await startPractice(page, "5");
    await option(page, 0).click();
    await expect(page.getByTestId("save-status").first()).toContainText("All answers saved");

    // move the end time to a few seconds from now
    const soon = Date.now() + 4_000;
    await admin()
      .from("attempts")
      .update({ started_at: new Date(soon - 10 * 60_000).toISOString(), ends_at: new Date(soon).toISOString() })
      .eq("id", attemptId);
    await page.reload();
    await expect(page).toHaveURL(new RegExp(`/results/${attemptId}$`), { timeout: 20_000 });
    await expect(page.getByTestId("score")).toBeVisible();
  });

  test("full mock opens with three sections and the CBNET layout", async ({ page }, info) => {
    await logIn(page, "/tests/net-engineering-full-mock");
    await expect(page.getByRole("heading", { name: "NET Engineering Full Mock" })).toBeVisible();
    await page.getByRole("button", { name: "Start test" }).click();
    await expect(page.getByTestId("exam-screen")).toBeVisible({ timeout: 20_000 });
    await expect(page.getByTestId("question-number")).toContainText("of 100");
    await expect(page.getByRole("tab")).toHaveCount(3);
    await expect(page.getByText("Practice simulation, not affiliated with NUST.")).toBeVisible();

    if (info.project.name === "desktop") {
      await expect(page.getByText("Your Image here")).toBeVisible();
      await expect(page.getByRole("button", { name: "Prev", exact: true })).toBeDisabled();
      await page.getByRole("button", { name: "Next Section" }).click();
      await expect(page.getByTestId("section-name")).toHaveText("Physics");
      await expect(page.getByTestId("question-number")).toHaveText("Question No : 1 of 60");
      await page.getByRole("button", { name: "Last" }).click();
      await expect(page.getByTestId("question-number")).toHaveText("Question No : 60 of 60");
      await page.getByRole("button", { name: "Help" }).click();
      await expect(page.getByRole("dialog", { name: "Help" })).toBeVisible();
      await page.keyboard.press("Escape");
    } else {
      await expect(page.getByText("Your Image here")).toBeHidden(); // no photograph on phones
      await page.getByRole("button", { name: "More" }).click();
      await page.getByRole("button", { name: "Next Section" }).click();
      await expect(page.getByTestId("section-name")).toHaveText("Physics");
    }
    await page.screenshot({ path: `test-results/mock-${info.project.name}.png`, fullPage: false });

    // going back to the instructions page offers to resume, not restart
    await page.goto("/tests/net-engineering-full-mock");
    await expect(page.getByRole("button", { name: "Resume test" })).toBeVisible();
  });
});

test.describe("test pages need a login", () => {
  test("logged-out visitors are sent to log in", async ({ page }) => {
    await page.goto("/tests");
    await expect(page).toHaveURL(/\/login\?next=%2Ftests$/);
  });

  test("the save endpoint refuses requests from other websites", async ({ request }) => {
    const res = await request.post(`/api/attempts/${randomUUID()}/responses`, {
      headers: { Origin: "https://evil.example", "Content-Type": "application/json" },
      data: { items: [{ position: 0, selected: 1, marked: false, time: 1 }] },
    });
    expect(res.status()).toBe(403);
  });

  test("the save endpoint does nothing without a login", async ({ request, baseURL }) => {
    const res = await request.post(`/api/attempts/${randomUUID()}/responses`, {
      headers: { Origin: baseURL!, "Content-Type": "application/json" },
      data: { items: [{ position: 0, selected: 1, marked: false, time: 1 }] },
    });
    expect(res.status()).toBe(401);
  });
});
