import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";
import { randomBytes, randomUUID } from "node:crypto";

/*
 * Dashboard daily-habit cards: Today's practice, the streak and the NET countdown.
 * A throwaway student is created, used and deleted.
 */

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
const configured = url.startsWith("https://") && !url.includes("your-project-ref") && serviceKey.length > 20;
const opts = { auth: { persistSession: false } };
const admin = () => createClient(url, serviceKey, opts);

test.describe("dashboard daily habit", () => {
  test.skip(!configured, "needs .env.local");
  let userId = "";
  let email = "";
  let password = "";

  test.beforeEach(async () => {
    email = `e2e-habit-${randomUUID().slice(0, 8)}@example.com`;
    password = `Pw${randomBytes(9).toString("base64url")}1`;
    const { data, error } = await admin().auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: "Habit Tester" } });
    if (error) throw error;
    userId = data.user.id;
  });

  test.afterEach(async () => {
    if (userId) await admin().auth.admin.deleteUser(userId);
  });

  test("new student: start a streak, set the NET date, start today's practice", async ({ page, isMobile }, info) => {
    await page.goto("/login?next=%2Fdashboard");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page).toHaveURL(/\/dashboard$/);

    // nothing done yet
    await expect(page.getByRole("heading", { name: "Today's practice" })).toBeVisible();
    await expect(page.getByText("0/10 today")).toBeVisible();
    await expect(page.getByText("Answer 10 questions today to start a streak.")).toBeVisible();
    await expect(page.getByRole("heading", { name: "When is your NET?" })).toBeVisible();

    // finish 10 answered questions through the API, then the streak starts
    const student = createClient(url, anonKey, opts);
    await student.auth.signInWithPassword({ email, password });
    const { data: physics } = await student.from("subjects").select("id").eq("slug", "physics").single();
    const { data: id, error } = await student.rpc("start_practice", { p_subject_id: physics!.id, p_topic_ids: null, p_count: 10, p_difficulty: "mixed" });
    if (error) throw error;
    await student.rpc("save_responses", {
      p_attempt_id: id,
      p_items: Array.from({ length: 10 }, (_, i) => ({ position: i, selected: 0, marked: false, time: 20 })),
    });
    await student.rpc("submit_attempt", { p_attempt_id: id });

    await page.reload();
    await expect(page.getByText("10/10 today")).toBeVisible();
    await expect(page.getByText("Done for today.")).toBeVisible();
    if (!isMobile) await expect(page.locator(".ring-fill")).toHaveCSS("stroke-dashoffset", "0px"); // the ring ends up full (phones show a bar instead)
    await expect(page.getByText(/^1$/).first()).toBeVisible();
    await expect(page.getByText("Today counts. Come back tomorrow to keep it going.")).toBeVisible();

    // set the NET date 30 days ahead (Pakistan time)
    const net = new Date(Date.now() + 5 * 3600_000 + 30 * 86_400_000).toISOString().slice(0, 10);
    await page.getByLabel("Your NET date").fill(net);
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByText("days to go")).toBeVisible();
    await expect(page.getByText("30", { exact: true })).toBeVisible();

    await page.screenshot({ path: info.outputPath("dashboard.png"), fullPage: true });

    // today's practice starts a 10-question test
    await page.getByRole("button", { name: "Practise 10 more" }).click();
    await expect(page).toHaveURL(/\/tests\/attempt\//);
  });
});
