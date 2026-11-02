import { defineConfig, devices } from "@playwright/test";

/**
 * Read environment variables from file.
 * https://github.com/motdotla/dotenv
 */
// import dotenv from 'dotenv';
// import path from 'path';
// dotenv.config({ path: path.resolve(__dirname, '.env') });

/**
 * See https://playwright.dev/docs/test-configuration.
 */
const isCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: "./e2e/playwright",
  /* Run tests in files in parallel */
  fullyParallel: true,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: isCI,
  /* Retry on CI only. One retry is enough to absorb a flake; two triples the cost of a real failure. */
  retries: isCI ? 1 : 0,
  /* On CI the app runs as a production build (see webServer), so pages are already
   * compiled. The earlier workers: 2 attempt was flaky because parallel logins raced
   * the dev server's on-demand webpack compile of /login; that race does not exist
   * with `next start`. */
  workers: isCI ? 2 : undefined,
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  reporter: isCI ? [["github"], ["html", { open: "never" }]] : "html",
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    // Use Chrome preinstalled on GitHub Actions runners
    channel: isCI ? "chrome" : undefined,

    /* Base URL to use in actions like `await page.goto('')`. */
    baseURL: "http://localhost:3000",

    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    trace: "on-first-retry",
  },

  /* Configure projects for major browsers */
  projects: [
    /*
     * Runs tests/auth.setup.ts first, logs in once as Fieldman1, and saves
     * the session to playwright/.auth/fieldman1.json. Every other project
     * below depends on this and reuses that saved session.
     */
    {
      name: "setup",
      testMatch: /.*\.setup\.ts/,
    },

    /*
     * storageState is intentionally NOT set here at the project level —
     * with 3 accounts across different roles, which session to use is a
     * per-test-file decision. Each spec picks its account explicitly, e.g.:
     *   test.use({ storageState: AUTH_FILES.superAdmin });
     * (see tests/helpers/roles.ts). Tests that don't call test.use() run
     * unauthenticated.
     */
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
      dependencies: ["setup"],
    },

    /* CI runs the preinstalled Chrome only (see `channel` above); Firefox/WebKit are not installed there. */
    ...(isCI
      ? []
      : [
          {
            name: "firefox",
            use: { ...devices["Desktop Firefox"] },
            dependencies: ["setup"],
          },
          {
            name: "webkit",
            use: { ...devices["Desktop Safari"] },
            dependencies: ["setup"],
          },
        ]),

    /* Test against mobile viewports. */
    // {
    //   name: 'Mobile Chrome',
    //   use: { ...devices['Pixel 5'] },
    // },
    // {
    //   name: 'Mobile Safari',
    //   use: { ...devices['iPhone 12'] },
    // },

    /* Test against branded browsers. */
    // {
    //   name: 'Microsoft Edge',
    //   use: { ...devices['Desktop Edge'], channel: 'msedge' },
    // },
    // {
    //   name: 'Google Chrome',
    //   use: { ...devices['Desktop Chrome'], channel: 'chrome' },
    // },
  ],

  /*
   * Run the Next.js server before starting the tests: the dev server locally, the
   * production build on CI (the CI workflow runs `bun run build` first).
   * NOTE: this only starts the app itself — Postgres & Redis (docker-compose)
   * must already be running (`docker compose up -d`) before you run tests,
   * since the app connects to localhost:5432 / localhost:6379.
   */
  webServer: {
    command: isCI ? "bun run start" : "bun run dev:webpack",
    url: "http://localhost:3000",
    reuseExistingServer: !process.env.CI,
    timeout: 120 * 1000,
  },
});
