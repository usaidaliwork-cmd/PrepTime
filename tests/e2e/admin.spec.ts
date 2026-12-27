import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";
import { randomBytes, randomUUID } from "node:crypto";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/*
 * The admin panel in a real browser (desktop only: admin work is done on a computer).
 * Everything the tests create is named E2E and removed afterwards with the service role,
 * so the real question bank and settings are left exactly as they were.
 */

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
const configured = url.startsWith("https://") && !url.includes("your-project-ref") && serviceKey.length > 20;
const admin = () => createClient(url, serviceKey, { auth: { persistSession: false } });

const tag = randomUUID().slice(0, 6).toUpperCase();
const QID = `PHY-E2E-${tag}`;
const IMPORT_ID = `PHY-E2E-${tag}9`;
const SLUG = `e2e-${tag.toLowerCase()}`;

async function makeUser(role: "admin" | "student") {
  const email = `e2e-adm-${randomUUID().slice(0, 8)}@example.com`;
  const password = `Pw${randomBytes(9).toString("base64url")}1`;
  const { data, error } = await admin().auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: "E2E Admin" } });
  if (error) throw error;
  if (role === "admin") await admin().from("profiles").update({ role: "admin" }).eq("id", data.user.id);
  return { id: data.user.id, email, password };
}

/** Next 16 keeps recently visited pages hidden in the page; only look at what is on screen. */
const shown = <T extends { filter: (o: { visible: boolean }) => T }>(l: T) => l.filter({ visible: true });

async function logIn(page: Page, u: { email: string; password: string }, next: string) {
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  await page.getByLabel("Email").fill(u.email);
  await page.getByLabel("Password").fill(u.password);
  await page.getByRole("button", { name: "Log in" }).click();
}

test.describe("admin panel", () => {
  test.skip(!configured, "needs .env.local");
  test.beforeEach(({}, info) => test.skip(info.project.name !== "desktop", "admin is tested on desktop"));

  const users: string[] = [];
  let percentile: unknown = 30;

  test.beforeAll(async () => {
    const { data } = await admin().from("settings").select("value").eq("key", "percentile_min_attempts").single();
    percentile = data?.value ?? 30;
  });

  test.afterAll(async () => {
    const db = admin();
    await db.from("settings").update({ value: percentile }).eq("key", "percentile_min_attempts");
    await db.from("questions").delete().like("external_id", `PHY-E2E-${tag}%`);
    await db.from("test_templates").delete().eq("slug", SLUG);
    await db.from("topics").delete().like("name", `E2E ${tag}%`);
    // only entries written by this test's own admin accounts
    if (users.length) await db.from("admin_audit_log").delete().in("admin_id", users);
    for (const id of users) await db.auth.admin.deleteUser(id);
  });

  test("questions, tests, settings and the log", async ({ page }) => {
    test.slow();
    const u = await makeUser("admin");
    users.push(u.id);
    await logIn(page, u, "/admin");
    await expect(shown(page.getByRole("heading", { name: "Admin overview" }))).toBeVisible({ timeout: 15_000 }); // statistics: several database round trips
    await expect(shown(page.getByRole("img", { name: /tests started per day/i }))).toBeVisible();
    await expect(shown(page.getByTestId("book-downloads")).getByRole("row", { name: /^Question book/ })).toBeVisible();
    await page.screenshot({ path: "test-results/admin-overview.png", fullPage: true });

    // search the bank
    await shown(page.getByRole("link", { name: "Questions", exact: true })).click();
    await shown(page.getByLabel("Search")).fill("PHY-");
    await shown(page.getByRole("button", { name: "Filter" })).click();
    await expect(shown(page.getByTestId("question-row")).first()).toBeVisible();

    // add a question with maths: the preview renders it
    await shown(page.getByRole("link", { name: "Add a question" })).click();
    await shown(page.getByLabel("Question ID")).fill(QID);
    await shown(page.getByLabel(/^Subject/)).selectOption({ label: "Physics" });
    await shown(page.getByLabel(/^Topic/)).selectOption({ index: 1 });
    await shown(page.getByLabel("Question", { exact: true })).fill("If $v = 2t^2$, what is $v$ at $t = 3$?");
    for (const [i, text] of ["$6$", "$12$", "$18$", "$36$"].entries()) await shown(page.getByLabel(`Option ${"ABCD"[i]}`, { exact: true })).fill(text);
    await expect(shown(page.getByTestId("preview")).locator(".katex").first()).toBeVisible();
    await page.screenshot({ path: "test-results/admin-editor.png", fullPage: true });
    await shown(page.getByRole("button", { name: "Add question" })).click();
    await expect(shown(page.getByText("Choose the correct option"))).toBeVisible(); // forgot the answer
    await shown(page.getByLabel("Option C is correct")).check();
    await shown(page.getByRole("button", { name: "Add question" })).click();
    await expect(page).toHaveURL(new RegExp(`/admin/questions/${QID}\\?saved=1`));
    await expect(shown(page.getByText("Saved as version 1."))).toBeVisible();

    // an edit becomes version 2; deactivate
    await shown(page.getByLabel("Solution")).fill("v = 2 × 9 = 18");
    await shown(page.getByRole("button", { name: "Save as a new version" })).click();
    await expect(shown(page.getByText("Saved as version 2."))).toBeVisible();
    await shown(page.getByRole("button", { name: "Deactivate" })).click();
    await expect(shown(page.getByText("Question deactivated"))).toBeVisible();

    // create and delete a test
    await page.goto("/admin/templates/new");
    await shown(page.getByLabel("Name", { exact: true })).fill(`E2E ${tag} Quiz`);
    await shown(page.getByLabel("Web address (slug)")).fill(SLUG);
    await shown(page.getByLabel("Code on the exam screen")).fill("E2E-1");
    await page.screenshot({ path: "test-results/admin-template.png", fullPage: true });
    await shown(page.getByLabel("Marks for a wrong answer")).fill("1");
    await shown(page.getByRole("button", { name: "Create test" })).click();
    await expect(shown(page.getByText("Marks for a wrong answer must be 0 or negative"))).toBeVisible();
    await shown(page.getByLabel("Marks for a wrong answer")).fill("-0.25");
    await shown(page.getByRole("button", { name: "Create test" })).click();
    await expect(shown(page.getByText("Saved."))).toBeVisible();
    await shown(page.getByLabel(/Type DELETE/)).fill("DELETE");
    await shown(page.getByRole("button", { name: "Delete test" })).click();
    await expect(shown(page.getByText("Test deleted."))).toBeVisible();

    // topics: subtopics can be opened and moved
    await page.goto("/admin/topics");
    await shown(page.getByTestId("subject-physics")).getByTestId("topic-row").first().locator("summary").click();
    await expect(shown(page.getByText("Move all of them")).first()).toBeVisible();
    await page.screenshot({ path: "test-results/admin-topics.png" });

    // a setting keeps its type
    await page.goto("/admin/settings");
    const row = shown(page.getByTestId("setting-row")).filter({ hasText: "percentile_min_attempts" });
    await row.getByRole("spinbutton").fill("31");
    await row.getByRole("button", { name: "Save" }).click();
    await expect(row.getByText("Saved.")).toBeVisible();

    // every change is in the log
    await page.goto("/admin");
    const log = shown(page.getByTestId("audit-log"));
    for (const action of ["question.create", "question.edit", "question.deactivate", "template.create", "template.delete", "setting.update"]) {
      await expect(log.getByText(action).first()).toBeVisible();
    }
  });

  test("bulk import from CSV with a dry run first", async ({ page }) => {
    const u = await makeUser("admin");
    users.push(u.id);
    const dir = mkdtempSync(join(tmpdir(), "e2e-import-"));
    const file = join(dir, "questions.csv");
    writeFileSync(
      file,
      `id,topic,subtopic,difficulty,question,option_a,option_b,option_c,option_d,answer,solution\n${IMPORT_ID},E2E ${tag} Topic,,easy,"Which is a vector, speed or velocity?",Speed,Velocity,Mass,Time,B,Velocity has direction\nBAD-1,x,,easy,q,a,b,c,d,B,\n`,
    );
    await logIn(page, u, "/admin/import");
    await page.getByLabel(/^Subject/).selectOption({ label: "Physics (PHY-…)" });
    await page.getByLabel("File (.json or .csv)").setInputFiles(file);
    await page.getByRole("button", { name: "Check file" }).click();
    const report = page.getByTestId("import-report");
    await expect(report).toContainText("2 rows in the file, 1 valid");
    await expect(report).toContainText("1 new");
    await expect(report).toContainText(`New topics will be created: E2E ${tag} Topic`);
    await expect(report).toContainText("BAD-1: id should start with PHY-");
    await report.getByRole("button", { name: "Import 1 question" }).click();
    await expect(page.getByTestId("import-done")).toContainText("1 added");

    const { data } = await admin().from("questions").select("external_id").eq("external_id", IMPORT_ID);
    expect(data).toHaveLength(1);
  });

  test("students get a plain 'not found' everywhere in /admin", async ({ page }) => {
    const u = await makeUser("student");
    users.push(u.id);
    await logIn(page, u, "/dashboard");
    await expect(page).toHaveURL(/\/dashboard$/);
    for (const path of ["/admin", "/admin/questions", "/admin/import", "/admin/settings"]) {
      const res = await page.goto(path);
      expect(res?.status()).toBe(404);
    }
  });
});
