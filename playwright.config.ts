import { defineConfig } from "@playwright/test";

/**
 * End-to-end tests: a real browser (Microsoft Edge, already installed on
 * Windows — no extra download) uses the real frontend + real backend.
 *
 * Requires the backend running on http://127.0.0.1:8000 (see ../charikaIA/README.md).
 * The frontend dev server is started automatically if it isn't running.
 */
export default defineConfig({
  testDir: "./e2e",
  timeout: 30_000,
  fullyParallel: false, // tests share the backend; keep them predictable
  workers: 1,
  reporter: [["list"]],
  globalTeardown: "./e2e/global-teardown.ts",
  use: {
    baseURL: "http://localhost:3000",
    channel: "msedge",
    headless: true,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  webServer: {
    command: "npm run dev",
    url: "http://localhost:3000",
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
