import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";
import { createHash, randomBytes, randomUUID } from "node:crypto";

/*
 * The main student journey from start to finish, plus checks that every page
 * loads without errors or anything blocked by the security policy.
 *
 * The account is created through the admin API: signing up through the form
 * would send a real email, and Supabase's built-in mailer allows only a few
 * per hour. The sign-up form's own checks are tested in auth.spec.ts.
 */

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
const configured = url.startsWith("https://") && !url.includes("your-project-ref") && serviceKey.length > 20;
const admin = () => createClient(url, serviceKey, { auth: { persistSession: false } });

/** Collect console errors and security-policy violations for the whole test. */
async function watchProblems(page: Page): Promise<string[]> {
  // Vercel serves this script only on its own hosting; elsewhere stand in an empty one
  await page.route("**/_vercel/insights/script.js", (r) => r.fulfill({ contentType: "text/javascript", body: "" }));
  const problems: string[] = [];
  // Some blocked actions (e.g. a library testing whether eval() is allowed) are not logged by the browser,
  // so report every Content-Security-Policy violation explicitly.
  await page.addInitScript(() =>
    document.addEventListener("securitypolicyviolation", (e) =>
      console.error(`CSP violation: ${e.violatedDirective} ${e.blockedURI} ${e.sourceFile}`),
    ),
  );
  page.on("console", (m) => {
    if (m.type() === "error") problems.push(`console: ${m.text()}`);
  });
  page.on("pageerror", (e) => problems.push(`page error: ${e.message}`));
  return problems;
}

test("public pages load cleanly with the security headers", async ({ page }) => {
  const problems = await watchProblems(page);
  for (const path of ["/", "/login", "/signup", "/forgot-password", "/about", "/privacy", "/terms"]) {
    const res = await page.goto(path);
    expect(res?.status(), path).toBe(200);
    const headers = res!.headers();
    expect(headers["content-security-policy"], path).toContain("frame-ancestors 'none'");
    expect(headers["content-security-policy"]).toContain("connect-src 'self'");
    expect(headers["strict-transport-security"]).toContain("max-age=");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    await expect(page.locator("h1").first()).toBeVisible();
  }
  const missing = await page.goto("/no-such-page");
  expect(missing?.status()).toBe(404);
  expect(problems.filter((p) => !p.includes("404"))).toEqual([]);
});

test.describe("student journey", () => {
  test.skip(!configured, "needs .env.local");
  let userId = "";

  test.afterEach(async () => {
    if (userId) await admin().auth.admin.deleteUser(userId);
  });

  test("log in → dashboard → practice test → results → review → history → progress", async ({ page }, info) => {
    test.slow();
    const problems = await watchProblems(page);
    const email = `e2e-flow-${randomUUID().slice(0, 8)}@example.com`;
    const password = `Pw${randomBytes(9).toString("base64url")}1`;
    const { data, error } = await admin().auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: "Ayesha Khan" } });
    if (error) throw error;
    userId = data.user.id;

    // everything the browser receives while the test is running
    const duringTest: string[] = [];
    let testRunning = false;
    page.on("response", async (res) => {
      if (testRunning && res.request().resourceType() !== "image") duringTest.push(await res.text().catch(() => ""));
    });

    await page.goto("/");
    await page.getByRole("link", { name: /log in/i }).first().click();
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByRole("heading", { name: "Welcome, Ayesha" })).toBeVisible();
    await expect(page.getByText("No tests yet.")).toBeVisible();

    await page.getByRole("link", { name: "Choose a test" }).click();
    await expect(page).toHaveURL(/\/tests$/);
    await page.getByLabel(/Number of questions/).fill("5");
    testRunning = true;
    await page.getByRole("button", { name: "Start practice" }).click();
    await expect(page.getByTestId("exam-screen")).toBeVisible();
    const attemptId = page.url().split("/").pop()!;

    // answer three questions
    const options = page.getByTestId("options").locator("label");
    for (let i = 0; i < 3; i++) {
      await options.nth(i % 4).click();
      await page.getByRole("button", { name: /^Save/ }).click();
    }
    await page.getByRole("button", { name: /Click here to FINISH/ }).click();
    await page.getByRole("dialog", { name: "Finish your test?" }).getByRole("button", { name: "Yes, finish test" }).click();
    await expect(page).toHaveURL(new RegExp(`/results/${attemptId}$`), { timeout: 15_000 }); // submitting grades on the server
    testRunning = false;

    // no answer key or solution reached the browser while the test was running
    expect(duringTest.join("\n")).not.toMatch(/"(correct_option|correct|solution)"\s*:/);

    await expect(page.getByTestId("score")).toContainText("/ 5");
    await expect(page.getByText("Unanswered", { exact: true })).toBeVisible();
    await page.getByRole("link", { name: "Review answers and solutions" }).click();
    await expect(page.getByTestId("review-question")).toHaveCount(5);

    await page.goto("/history");
    await expect(page.getByTestId("history-row")).toHaveCount(1);
    await page.goto("/progress");
    await expect(page.getByTestId("progress-topic").first()).toBeVisible();
    await page.goto("/dashboard");
    await expect(page.getByRole("img", { name: /score in each finished test/i })).toBeVisible();

    if (info.project.name === "mobile") await page.screenshot({ path: "test-results/flow-dashboard-mobile.png", fullPage: true });
    expect(problems).toEqual([]);
  });
});

test.describe("one student cannot reach another's test", () => {
  test.skip(!configured, "needs .env.local");
  const ids: string[] = [];
  test.afterEach(async () => {
    for (const id of ids.splice(0)) await admin().auth.admin.deleteUser(id);
  });

  test("B cannot open, save into, submit or list A's running test", async ({ page, baseURL }) => {
    test.slow();
    const password = `Pw${randomBytes(9).toString("base64url")}1`;
    const make = async (tag: string) => {
      const email = `e2e-${tag}-${randomUUID().slice(0, 8)}@example.com`;
      const { data, error } = await admin().auth.admin.createUser({ email, password, email_confirm: true });
      if (error) throw error;
      ids.push(data.user.id);
      return email;
    };
    const emailA = await make("a");
    const emailB = await make("b");

    // A starts a practice test (through the API, as A)
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
    const asA = createClient(url, anonKey, { auth: { persistSession: false } });
    const signIn = await asA.auth.signInWithPassword({ email: emailA, password });
    if (signIn.error) throw signIn.error;
    const { data: maths } = await asA.from("subjects").select("id").eq("slug", "mathematics").single();
    const { data: attemptA, error: startError } = await asA.rpc("start_practice", {
      p_subject_id: maths!.id, p_topic_ids: null, p_count: 5, p_difficulty: "mixed",
    });
    if (startError) throw startError;

    // B logs in through the site
    await page.goto("/login?next=/dashboard");
    await page.getByLabel("Email").fill(emailB);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Log in" }).click();
    await page.waitForURL((u) => u.pathname === "/dashboard");

    // the exam screen, result and review pages: not found
    for (const path of [`/tests/attempt/${attemptA}`, `/results/${attemptA}`, `/results/${attemptA}/review`]) {
      await page.goto(path);
      await expect(page.getByText("Page not found").filter({ visible: true }), path).toBeVisible();
    }

    // saving answers into A's test, and submitting it: refused, with B's login cookie
    const headers = { Origin: baseURL!, "Content-Type": "application/json" };
    const save = await page.request.post(`/api/attempts/${attemptA}/responses`, {
      headers, data: { items: [{ position: 0, selected: 1, marked: false, time: 1 }] },
    });
    expect(save.status()).toBe(404);
    const submit = await page.request.post(`/api/attempts/${attemptA}/submit`, { headers, data: {} });
    expect(submit.status()).toBe(404);

    // B's own pages show nothing of A's
    await page.goto("/history");
    await expect(page.getByText("No tests yet").filter({ visible: true })).toBeVisible();
    await page.goto("/tests");
    await expect(page.getByText("Continue where you left off")).toHaveCount(0);

    // and A's test is untouched
    const { data: after } = await admin().from("attempts").select("status").eq("id", attemptA).single();
    expect(after!.status).toBe("in_progress");
    const { count } = await admin().from("responses").select("*", { count: "exact", head: true })
      .eq("attempt_id", attemptA).not("selected_option", "is", null);
    expect(count).toBe(0);
  });
});

test("too many log-in attempts for one email are refused before Supabase is asked", async ({ page }) => {
  test.skip(!configured, "needs .env.local");
  const email = `e2e-limit-${randomUUID().slice(0, 8)}@example.com`;
  const key = `login:email:${createHash("sha256").update(email).digest("hex").slice(0, 32)}`;
  // use up this email's 10 tries (same counter the site uses)
  for (let i = 0; i < 10; i++) await admin().rpc("rate_limit_hit", { p_key: key, p_max: 10, p_window_seconds: 900 });
  try {
    await page.goto("/login");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill("Wrong-password-1");
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page.getByText("Too many attempts. Please wait a few minutes and try again.")).toBeVisible();
  } finally {
    await admin().from("rate_limits").delete().eq("key", key);
  }
});
