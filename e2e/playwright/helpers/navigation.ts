import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";

/**
 * Converted from open-ongoing.yaml.
 * Lands on the SPK Ongoing list and asserts its header/placeholder content.
 */
export async function gotoOngoing(page: Page): Promise<void> {
  await page.goto("/work-orders/ongoing");

  await expect(page.getByText(/Surat Perintah Kerja.*Ongoing/)).toBeVisible();
  await expect(page.getByText("List Ongoing")).toBeVisible();
  await expect(page.getByText("Logout (topbar)")).toBeVisible();
}
