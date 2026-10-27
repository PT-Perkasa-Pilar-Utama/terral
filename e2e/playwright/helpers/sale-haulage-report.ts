import type { Locator, Page, Request } from "@playwright/test";
import { expect } from "@playwright/test";

export const REPORT_PAGE_PATH = "/reporting/sale-haulage";
export const REPORT_TITLE = "REKAPITULASI PENJUALAN JASA ANGKUT";
export const EXPORT_PATH_SUFFIX = "/export";
export const DATA_TIMEOUT_MS = 15_000;

const REPORT_API_PATH = "/reporting/sale-haulage";
const SIDEBAR_GROUP_NAME = "Rekapitulasi";
const SIDEBAR_SUBGROUP_NAME = "Penjualan";
const SIDEBAR_LEAF_NAME = "Jasa Angkut";
const JAKARTA_TIME_ZONE = "Asia/Jakarta";
const MS_PER_DAY = 86_400_000;
const ISO_DATE_LENGTH = 10;

// Calendar days are carried as UTC-midnight Dates so arithmetic never drifts with the runner's timezone.
export function jakartaToday(): Date {
  const iso = new Intl.DateTimeFormat("en-CA", { timeZone: JAKARTA_TIME_ZONE }).format(new Date());
  return new Date(`${iso}T00:00:00Z`);
}

export function shiftDays(base: Date, days: number): Date {
  return new Date(base.getTime() + days * MS_PER_DAY);
}

export function toIso(date: Date): string {
  return date.toISOString().slice(0, ISO_DATE_LENGTH);
}

export function firstDayOfMonth(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
}

export function monthLabel(date: Date): string {
  return new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function waitForReportRequest(
  page: Page,
  matches: (url: URL) => boolean,
  pathSuffix = "",
): Promise<Request> {
  return page.waitForRequest((request) => {
    const url = new URL(request.url());
    // The page route shares the API path, so the page document and Next.js prefetches would match
    // on path alone. Only the report API carries date_from.
    return (
      url.pathname.endsWith(`${REPORT_API_PATH}${pathSuffix}`) &&
      url.searchParams.has("date_from") &&
      matches(url)
    );
  });
}

/** Opens the page by URL and returns the first report request it fired. */
export async function openSaleHaulage(page: Page): Promise<Request> {
  const firstRequest = waitForReportRequest(page, () => true);
  await page.goto(REPORT_PAGE_PATH);
  await expect(reportTitle(page)).toBeVisible();
  return firstRequest;
}

export function sidebarReportGroup(page: Page): Locator {
  return page.getByRole("button", { name: SIDEBAR_GROUP_NAME, exact: true });
}

/** Opens the page by clicking Rekapitulasi > Penjualan > Jasa Angkut, in that order. */
export async function openSaleHaulageFromSidebar(page: Page): Promise<Request> {
  const firstRequest = waitForReportRequest(page, () => true);
  await page.goto("/");

  // The groups start collapsed. Clicking waits for the expand animation to settle, so each
  // click only lands once the next level is really clickable (a collapsed item is clipped but still "visible").
  await sidebarReportGroup(page).click();
  await page.getByRole("button", { name: SIDEBAR_SUBGROUP_NAME, exact: true }).click();
  await page.getByRole("link", { name: SIDEBAR_LEAF_NAME, exact: true }).click();

  await expect(reportTitle(page)).toBeVisible();
  return firstRequest;
}

export function reportTitle(page: Page): Locator {
  return page.getByText(REPORT_TITLE, { exact: true });
}

export function columnHeader(page: Page, name: string): Locator {
  return page.getByRole("columnheader", { name, exact: true });
}

// A role query on "TOTAL" text would also match the "Total" column header, hence the exact cell name.
export function totalLabelCell(page: Page): Locator {
  return page.getByRole("cell", { name: "TOTAL", exact: true });
}

export function emptyState(page: Page): Locator {
  return page.getByText("Data tidak ditemukan");
}
