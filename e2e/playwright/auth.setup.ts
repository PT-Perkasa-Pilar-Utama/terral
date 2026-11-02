import { test as setup, expect } from "@playwright/test";
import { TEST_USERS } from "./helpers/roles";

/**
 * Converted from login-super-admin.yaml / login-fieldman-1.yaml /
 * login-fieldman-2.yaml (+ open-login.yaml).
 *
 * Each user in TEST_USERS gets logged in once here; the resulting session is
 * saved to disk and reused by other tests via `storageState` instead of
 * re-running a login flow before every single test (see
 * e2e/playwright/helpers/roles.ts for the account list, and
 * playwright.config.ts for how the "setup" project is wired up as a
 * dependency).
 *
 * To use a specific role/account in a test file:
 *   import { AUTH_FILES } from '../helpers/roles';
 *   test.use({ storageState: AUTH_FILES.superAdmin });
 */
for (const user of TEST_USERS) {
  setup(`authenticate as ${user.label}`, async ({ page }) => {
    setup.setTimeout(60_000);
    // Maestro's open-login.yaml starts with `clearState` — not needed here,
    // since each Playwright setup test already runs in a fresh, isolated
    // browser context with no prior storage.
    await page.goto("/login");

    await expect(page.getByText("Welcome back,")).toBeVisible({ timeout: 35_000 });

    // Confirmed via error-context.md page snapshot: these are plain
    // textboxes with accessible names "Username" / "Password" (no
    // data-testid or literal id in the a11y tree) — getByRole is also
    // Playwright's own recommended locator strategy.
    await page.getByRole("textbox", { name: "Username" }).fill(user.username);
    await page.getByRole("textbox", { name: "Password" }).fill(user.password);

    await page.getByRole("button", { name: "Login" }).click();

    await expect(page.getByText("WORK ORDER MANAGEMENT (SPK)")).toBeVisible({ timeout: 35_000 });
    await expect(page.getByText("ONGOING", { exact: true })).toBeVisible({ timeout: 15_000 });

    await page.context().storageState({ path: user.authFile });
  });
}
