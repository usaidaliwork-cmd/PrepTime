import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";

// Security test against the REAL Supabase project in .env.local.
// Run with: npm run test:security
export default defineConfig(({ mode }) => ({
  resolve: { tsconfigPaths: true },
  test: {
    include: ["tests/security/**/*.test.ts"],
    env: loadEnv(mode, process.cwd(), ""),
    testTimeout: 30_000,
    hookTimeout: 60_000,
    environment: "node",
    fileParallelism: false,
  },
}));
