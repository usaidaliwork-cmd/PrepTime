import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";
import { randomBytes, randomUUID } from "node:crypto";

/*
 * Result, review, history, topic progress and dashboard pages, in a real
 * browser. A finished test is prepared through the API first (fast), then the
 * pages are checked as the student sees them.
 */

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
const configured = url.startsWith("https://") && !url.includes("your-project-ref") && serviceKey.length > 20;
const opts = { auth: { persistSession: false } };
const admin = () => createClient(url, serviceKey, opts);

test.describe("results and progress", () => {
  test.skip(!configured, "needs .env.local");
  let userId = "";
  let email = "";
  let password = "";
  let student: SupabaseClient;
  let attemptId = "";

  test.beforeEach(async () => {
    email = `e2e-results-${randomUUID().slice(0, 8)}@example.com`;
    password = `Pw${randomBytes(9).toString("base64url")}1`;
    const { data, error } = await admin().auth.admin.createUser({ email, password, email_confirm: true });
    if (error) throw error;
    userId = data.user.id;
    student = createClient(url, anonKey, opts);
    await student.auth.signInWithPassword({ email, password });

    // a finished 10-question Physics practice: 6 answered (first one marked), 4 left blank
    const { data: physics } = await student.from("subjects").select("id").eq("slug", "physics").single();
    const { data: id, error: startError } = await student.rpc("start_practice", {
      p_subject_id: physics!.id, p_topic_ids: null, p_count: 10, p_difficulty: "mixed",
    });
    if (startError) throw startError;
    attemptId = id as string;
    await student.rpc("save_responses", {
      p_attempt_id: attemptId,
      p_items: Array.from({ length: 6 }, (_, i) => ({ position: i, selected: 0, marked: i === 0, time: 20 + i })),
    });
    await student.rpc("submit_attempt", { p_attempt_id: attemptId });
  });

  test.afterEach(async () => {
    if (userId) await admin().auth.admin.deleteUser(userId);
  });

  async function logIn(page: Page, next: string) {
    await page.goto(`/login?next=${encodeURIComponent(next)}`);
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page).toHaveURL(new RegExp(`${next.replace(/[?]/g, "\\?")}$`));
  }

  test("result page, review with filters, history", async ({ page }, info) => {
    await logIn(page, `/results/${attemptId}`);
    await expect(page.getByRole("heading", { name: "Physics Practice" })).toBeVisible();
    await expect(page.getByTestId("score")).toContainText("/ 10");
    await expect(page.getByRole("heading", { name: "By topic" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Slowest questions" })).toBeVisible();
    await expect(page.getByText("Unanswered", { exact: true })).toBeVisible();
    await page.screenshot({ path: `test-results/result-${info.project.name}.png`, fullPage: true });

    await page.getByRole("link", { name: "Review answers and solutions" }).click();
    await expect(page).toHaveURL(new RegExp(`/results/${attemptId}/review$`));
    await expect(page.getByTestId("review-question")).toHaveCount(10);
    await expect(page.getByText("Solution", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Correct answer").first()).toBeVisible();
    await page.screenshot({ path: `test-results/review-${info.project.name}.png` });

    await page.getByRole("link", { name: "Unanswered", exact: true }).click();
    await expect(page.getByTestId("review-question")).toHaveCount(4);
    await page.getByRole("link", { name: "Marked", exact: true }).click();
    await expect(page.getByTestId("review-question")).toHaveCount(1);
    // the review page rejects nonsense filters instead of failing
    await page.goto(`/results/${attemptId}/review?filter=<script>&section=99`);
    await expect(page.getByTestId("review-question")).toHaveCount(10);

    await page.goto("/history");
    await expect(page.getByTestId("history-row")).toHaveCount(1);
    await expect(page.getByTestId("history-row")).toContainText("Physics Practice");
  });

  test("topic progress, practice this topic, dashboard", async ({ page }, info) => {
    await logIn(page, "/progress");
    await expect(page.getByTestId("progress-topic").first()).toBeVisible();
    await expect(page.getByText("Not enough data").first()).toBeVisible(); // only a few questions per topic so far
    await page.screenshot({ path: `test-results/progress-${info.project.name}.png`, fullPage: true });

    await page.getByRole("button", { name: "Practice this topic" }).first().click();
    await expect(page).toHaveURL(/\/tests\/attempt\/[0-9a-f-]{36}$/);
    await expect(page.getByTestId("exam-screen")).toBeVisible();
    await expect(page.getByTestId("exam-screen").getByText(/ Practice$/).filter({ visible: true }).first()).toBeVisible();

    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { name: "Your scores" })).toBeVisible();
    await expect(page.getByRole("img", { name: /score in each finished test/i })).toBeVisible();
    await expect(page.getByText("Physics Practice").filter({ visible: true }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: "Resume" })).toBeVisible(); // the practice just started
    await page.screenshot({ path: `test-results/dashboard-${info.project.name}.png`, fullPage: true });
  });

  test("answers stay hidden while a test is running", async ({ page }) => {
    const { data: english } = await student.from("subjects").select("id").eq("slug", "english").single();
    const { data: running } = await student.rpc("start_practice", {
      p_subject_id: english!.id, p_topic_ids: null, p_count: 5, p_difficulty: "mixed",
    });
    const review = await student.rpc("get_attempt_review", { p_attempt_id: running });
    expect(review.error?.message).toMatch(/attempt_in_progress/);

    await logIn(page, "/dashboard");
    await page.goto(`/results/${running}/review`);
    await expect(page).toHaveURL(new RegExp(`/tests/attempt/${running}$`));
  });

  test("another student's result is not found", async ({ page }) => {
    const otherEmail = `e2e-other-${randomUUID().slice(0, 8)}@example.com`;
    const { data } = await admin().auth.admin.createUser({ email: otherEmail, password, email_confirm: true });
    try {
      await page.goto(`/login?next=${encodeURIComponent(`/results/${attemptId}`)}`);
      await page.getByLabel("Email").fill(otherEmail);
      await page.getByLabel("Password").fill(password);
      await page.getByRole("button", { name: "Log in" }).click();
      await expect(page.getByText("Page not found").filter({ visible: true })).toBeVisible();
      await page.goto(`/results/${attemptId}/review`);
      await expect(page.getByText("Page not found").filter({ visible: true })).toBeVisible();
    } finally {
      await admin().auth.admin.deleteUser(data.user!.id);
    }
  });
});
