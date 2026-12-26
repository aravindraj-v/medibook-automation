import { defineConfig } from "@playwright/test";

// Runs generated specs (specs/) and the reference spec against the MediBook named by MEDIBOOK_BASE_URL.
// One worker, no retries: the MediBook server holds one database and one clock, and a failure is a finding.
export default defineConfig({
  testDir: ".",
  testMatch: ["specs/**/*.spec.ts", "tests-foundation/reference/**/*.spec.ts", "tests-foundation/failing-sample/**/*.spec.ts", ".scratch/specs/**/*.spec.ts"],
  timeout: 30_000,
  expect: { timeout: 7_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  outputDir: "test-results",
  use: {
    baseURL: process.env.MEDIBOOK_BASE_URL,
    // a public CI log or artifact must never hold a trace (it records the MediBook address and page content)
    trace: process.env.GITHUB_ACTIONS === "true" ? "off" : "retain-on-failure",
    screenshot: "off",
    video: "off",
    serviceWorkers: "block",
  },
  projects: [{ name: "chromium", use: { browserName: "chromium" } }],
});
