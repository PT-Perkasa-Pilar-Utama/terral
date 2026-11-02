import { expect } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";
import { monthNumberFromLabel, monthNumberOf } from "./dates";

export const HOME_PATH = "/";
export const PURCHASE_HAULAGE_TITLE = /rekapitulasi pembelian jasa angkut kendaraan eksternal/i;

const MAX_MONTH_STEPS = 6;

export type FilterSlug =
  | "nama-pemasok"
  | "nama-pelanggan"
  | "nama-sopir"
  | "lokasi-asal"
  | "lokasi-tujuan"
  | "jenis-kendaraan";

export type FilterDefinition = {
  slug: FilterSlug;
  label: string;
  allLabel: string;
};

export const PURCHASE_HAULAGE_FILTERS: readonly FilterDefinition[] = [
  { slug: "nama-pemasok", label: "Nama Pemasok", allLabel: "Semua Pemasok" },
  { slug: "lokasi-asal", label: "Lokasi Asal", allLabel: "Semua Asal" },
  { slug: "lokasi-tujuan", label: "Lokasi Tujuan", allLabel: "Semua Tujuan" },
  { slug: "jenis-kendaraan", label: "Jenis Kendaraan", allLabel: "Semua Jenis Kendaraan" },
];

export async function openPurchaseHaulage(page: Page): Promise<void> {
  await page.goto(HOME_PATH);

  const targetLink = page.locator('aside a[href="/reporting/purchase-haulage"]');

  const pembelianButton = page.getByRole("button", { name: /^(Rekapitulasi )?Pembelian$/ });
  if (!(await pembelianButton.isVisible())) {
    const reportingAccordion = page.getByRole("button", { name: /^(Reporting|Rekapitulasi)$/ });
    if (await reportingAccordion.isVisible()) {
      await reportingAccordion.click();
    }
  }

  if (await pembelianButton.isVisible()) {
    const isPembelianOpen = (await pembelianButton.locator(".rotate-180").count()) > 0;
    if (!isPembelianOpen) {
      await pembelianButton.click();
    }
  }

  await expect(targetLink).toBeVisible();
  await targetLink.click();

  await expect(page.getByText(PURCHASE_HAULAGE_TITLE).first()).toBeVisible();
}

export function filterContainer(page: Page, slug: FilterSlug): Locator {
  return page.getByTestId(`filter-${slug}`);
}

export function filterTrigger(page: Page, slug: FilterSlug): Locator {
  return page.getByTestId(`filter-${slug}-trigger`);
}

export function filterPopover(page: Page, slug: FilterSlug): Locator {
  return filterContainer(page, slug).getByTestId("cascading-filter-popover");
}

export function exportButton(page: Page): Locator {
  return page.getByRole("button", { name: /export report/i });
}

/** Opens the dropdown, clicks the Nth option, and returns that option's name. */
export async function selectNthOption(
  page: Page,
  slug: FilterSlug,
  index: number,
): Promise<string> {
  await filterTrigger(page, slug).click();
  const option = filterPopover(page, slug).getByTestId("filter-option").nth(index);
  await expect(option).toBeVisible();
  const name = (await option.innerText()).trim();
  await option.click();
  return name;
}

export async function closeFilter(page: Page, slug: FilterSlug): Promise<void> {
  await filterPopover(page, slug).getByRole("button", { name: "Tutup" }).click();
  await expect(filterPopover(page, slug)).toBeHidden();
}

export function dateTrigger(page: Page): Locator {
  return page.getByTestId("date-range-picker-trigger");
}

export function datePopover(page: Page): Locator {
  return page.getByTestId("date-picker-popover");
}

export async function openDatePicker(page: Page): Promise<void> {
  if (await datePopover(page).isVisible()) return;
  await dateTrigger(page).click();
  await expect(datePopover(page)).toBeVisible();
}

/** Steps the calendar with the < and > buttons until the month of `iso` is shown. */
export async function showMonthOf(page: Page, iso: string): Promise<void> {
  const label = page.getByTestId("date-picker-month-label");
  const target = monthNumberOf(iso);

  for (let step = 0; step < MAX_MONTH_STEPS; step += 1) {
    const current = monthNumberFromLabel((await label.textContent()) ?? "");
    if (current === target) return;
    const direction = current > target ? "date-picker-prev-month" : "date-picker-next-month";
    await page.getByTestId(direction).click();
  }
  throw new Error(`Date picker could not reach the month of ${iso}`);
}

export async function clickDay(page: Page, iso: string): Promise<void> {
  await showMonthOf(page, iso);
  await page.getByTestId(`date-picker-day-${iso}`).click();
}

export async function expectDayEnabled(page: Page, iso: string, enabled: boolean): Promise<void> {
  await showMonthOf(page, iso);
  const day = page.getByTestId(`date-picker-day-${iso}`);
  if (enabled) {
    await expect(day).toBeEnabled();
  } else {
    await expect(day).toBeDisabled();
  }
}

/** First click sets the start date, second click sets the end date. */
export async function pickRange(page: Page, from: string, to: string): Promise<void> {
  await openDatePicker(page);
  await clickDay(page, from);
  await clickDay(page, to);
}
