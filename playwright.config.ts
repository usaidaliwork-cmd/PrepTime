import { defineConfig, devices } from "@playwright/test";
import { existsSync } from "node:fs";

// Tests that talk to Supabase read the same keys as the app.
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const PORT = 3100;
// Set E2E_BASE_URL (e.g. https://prep-time-zeta.vercel.app) to test the live site instead of a local build.
const LIVE = process.env.E2E_BASE_URL;

export default defineConfig({
  // These tests use the real Supabase project in Mumbai over the internet, where one database
  // round trip can take a second or more; a page or save makes several.
  expect: { timeout: 10_000 },
  testDir: "./tests/e2e",
  fullyParallel: true,
  retries: process.env.CI ? 2 : 0,
  reporter: "list",
  use: {
    baseURL: LIVE ?? `http://localhost:${PORT}`,
    trace: "on-first-retry",
  },
  projects: [
    { name: "mobile", use: { ...devices["Pixel 7"] } },
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: LIVE
    ? undefined
    : {
        command: `npm run build && npm run start -- --port ${PORT}`,
        url: `http://localhost:${PORT}`,
        env: { NEXT_PUBLIC_SITE_URL: `http://localhost:${PORT}` },
        reuseExistingServer: !process.env.CI,
        timeout: 300_000,
      },
});
