import { readFile } from "node:fs/promises";
import { test, expect } from "@playwright/test";
import { AUTH_FILES } from "../helpers/roles";
import {
  closeFilter,
  dateTrigger,
  exportButton,
  filterTrigger,
  selectNthOption,
} from "../helpers/reporting";
import type { FilterSlug } from "../helpers/reporting";
import {
  DATA_TIMEOUT_MS,
  EXPORT_PATH_SUFFIX,
  REPORT_PAGE_PATH,
  columnHeader,
  firstDayOfMonth,
  jakartaToday,
  openSaleHaulage,
  openSaleHaulageFromSidebar,
  reportTitle,
  sidebarReportGroup,
  toIso,
  totalLabelCell,
  waitForReportRequest,
} from "../helpers/sale-haulage-report";

/**
 * Proves who can open the Rekapitulasi Penjualan Jasa Angkut page (AC-R19) and that
 * the export downloads a real xlsx carrying the active filters (AC-R32). It does not
 * cover the loading-state export lock (AC-R32.01, needs a stalled API) or the xlsx
 * cell contents.
 *
 * Data precondition (@needs-data): run `bun run db:seed`, then the reporting QA seed
 * (seed-reporting-qa.ts) on the same day as the test run, so done trucking_only SPK
 * for several customers sit inside the current month and the 62-day window.
 */
const XLSX_ZIP_SIGNATURE = "PK";
const EXPORT_FILENAME = /^Rekapitulasi_Penjualan_Jasa_Angkut_\d{8}_\d{4}\.xlsx$/;
const FIRST_OPTION = 0;

const FILTER_SLUGS: FilterSlug[] = [
  "nama-pelanggan",
  "lokasi-asal",
  "lokasi-tujuan",
  "jenis-kendaraan",
];

// The view renders "No. SJ BDS" while AC-R19.02 says "NO. S/J BDS"; this follows the view until BA confirms.
const COLUMN_HEADERS = [
  "No",
  "Tanggal",
  "Nama Pelanggan",
  "Asal",
  "Tujuan",
  "No. SJ BDS",
  "Nopol",
  "Nama Material",
  "Qty Loading",
  "Qty Unloading",
  "Selisih Load-Unload",
  "Harsat",
  "DPP",
  "PPN",
  "Total",
];

test.describe("Sale Haulage Report — access and export", () => {
  test.use({ storageState: AUTH_FILES.superAdmin });

  test(
    "AC-R19.02 — opens from the sidebar with the current-month range, filters, table and totals",
    { tag: ["@reporting", "@ac-R19", "@needs-data"] },
    async ({ page }) => {
      const today = jakartaToday();

      const firstRequest = await openSaleHaulageFromSidebar(page);

      const params = new URL(firstRequest.url()).searchParams;
      expect(params.get("date_from")).toBe(toIso(firstDayOfMonth(today)));
      expect(params.get("date_to")).toBe(toIso(today));
      await expect(dateTrigger(page)).toBeVisible();
      for (const slug of FILTER_SLUGS) {
        await expect(filterTrigger(page, slug)).toBeVisible();
      }
      for (const header of COLUMN_HEADERS) {
        await expect(columnHeader(page, header)).toBeVisible({ timeout: DATA_TIMEOUT_MS });
      }
      await expect(totalLabelCell(page)).toBeVisible();
      await expect(exportButton(page)).toBeEnabled();
    },
  );

  test(
    "AC-R32.02 — export downloads an xlsx file named after the report",
    { tag: ["@reporting", "@ac-R32", "@needs-data"] },
    async ({ page }) => {
      await openSaleHaulage(page);
      await expect(exportButton(page)).toBeEnabled({ timeout: DATA_TIMEOUT_MS });
      const downloadPromise = page.waitForEvent("download");

      await exportButton(page).click();

      const download = await downloadPromise;
      expect(download.suggestedFilename()).toMatch(EXPORT_FILENAME);
      const content = await readFile(await download.path());
      expect(content.subarray(0, XLSX_ZIP_SIGNATURE.length).toString("latin1")).toBe(
        XLSX_ZIP_SIGNATURE,
      );
    },
  );

  test(
    "AC-R32.05 — export sends the active customer filter",
    { tag: ["@reporting", "@ac-R32", "@needs-data"] },
    async ({ page }) => {
      await openSaleHaulage(page);
      await selectNthOption(page, "nama-pelanggan", FIRST_OPTION);
      await closeFilter(page, "nama-pelanggan");
      await expect(exportButton(page)).toBeEnabled({ timeout: DATA_TIMEOUT_MS });
      const exportRequest = waitForReportRequest(
        page,
        (url) => url.searchParams.getAll("customer_id").length === 1,
        EXPORT_PATH_SUFFIX,
      );
      const downloadPromise = page.waitForEvent("download");

      await exportButton(page).click();

      await exportRequest;
      expect((await downloadPromise).suggestedFilename()).toMatch(EXPORT_FILENAME);
    },
  );

  test.describe("as non super admin", () => {
    test.use({ storageState: AUTH_FILES.fieldman1 });

    // No numbered AC covers the denial; it is the negative side of the FE-S5-01 super_admin route guard.
    test(
      "AC-R19.01 — a field user has no Reporting menu and cannot reach the page",
      { tag: ["@reporting", "@ac-R19"] },
      async ({ page }) => {
        await page.goto(REPORT_PAGE_PATH);

        await expect(page).toHaveURL((url) => !url.pathname.startsWith(REPORT_PAGE_PATH));
        await expect(reportTitle(page)).toBeHidden();
        await expect(exportButton(page)).toBeHidden();
        await expect(sidebarReportGroup(page)).toBeHidden();
      },
    );
  });
});
