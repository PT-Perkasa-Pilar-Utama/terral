import { test, expect } from "@playwright/test";
import { AUTH_FILES } from "../helpers/roles";
import {
  closeFilter,
  datePopover,
  exportButton,
  expectDayEnabled,
  filterContainer,
  filterPopover,
  filterTrigger,
  openDatePicker,
  pickRange,
  selectNthOption,
} from "../helpers/reporting";
import type { FilterSlug } from "../helpers/reporting";
import {
  DATA_TIMEOUT_MS,
  columnHeader,
  emptyState,
  jakartaToday,
  monthLabel,
  openSaleHaulage,
  shiftDays,
  toIso,
  waitForReportRequest,
} from "../helpers/sale-haulage-report";

/**
 * Proves the date-range window and validation (AC-R21) and the customer filter plus
 * cascade reset when the date changes (AC-R20, AC-R22). It does not cover the MRTM
 * matrices, quantity-type columns (AC-R23) or dropdown search (AC-R24).
 *
 * Data precondition (@needs-data): run `bun run db:seed`, then the reporting QA seed
 * (seed-reporting-qa.ts) on the same day as the test run. It anchors every SPK on
 * today, so a seed from yesterday pushes the day-61 boundary row out of the window.
 * For sale-haulage it leaves days 31-60 empty and puts rows on day 0 and day 62.
 */
export const MAX_DATE_DIFF_DAYS = 61;
// Seed view SH/TA "empty range" covers 40-50 days ago; day 45 sits in the middle of it.
const EMPTY_DAY_OFFSET = -45;
const DAY_OUTSIDE_WINDOW_OFFSET = -(MAX_DATE_DIFF_DAYS + 1);
const SHORT_RANGE_START_OFFSET = -6;
const SHORT_RANGE_END_OFFSET = -1;
const REVERSED_START_OFFSET = -2;
const REVERSED_END_OFFSET = -7;
const FIRST_OPTION = 0;
const SECOND_OPTION = 1;
const MULTI_SELECT_COUNT = 2;
const DATE_ORDER_ERROR = "Tanggal akhir tidak boleh lebih awal dari tanggal awal";
const RANGE_LIMIT_ERROR = "Rentang tanggal maksimal adalah 62 hari";
const SINGLE_VALUE_MARK = "(SATU)";
const CASCADE_SLUGS: FilterSlug[] = ["nama-pelanggan", "lokasi-asal", "lokasi-tujuan"];

test.describe("Sale Haulage Report — date range and filters", () => {
  test.use({ storageState: AUTH_FILES.superAdmin });

  const today = jakartaToday();
  const earliestAllowed = toIso(shiftDays(today, -MAX_DATE_DIFF_DAYS));

  test(
    "AC-R21.01 — date picker shows the month header, navigation and the 62-day window",
    { tag: ["@reporting", "@ac-R21"] },
    async ({ page }) => {
      await openSaleHaulage(page);

      await openDatePicker(page);

      await expect(page.getByTestId("date-picker-month-label")).toContainText(monthLabel(today));
      await expect(page.getByTestId("date-picker-prev-month")).toBeVisible();
      await expect(page.getByTestId("date-picker-next-month")).toBeVisible();
      await expectDayEnabled(page, toIso(today), true);
      await expectDayEnabled(page, earliestAllowed, true);
    },
  );

  test(
    "AC-R21.02 — a day older than 62 days can still be picked as a start date",
    { tag: ["@reporting", "@ac-R21"] },
    async ({ page }) => {
      await openSaleHaulage(page);

      await openDatePicker(page);

      await expectDayEnabled(page, toIso(shiftDays(today, DAY_OUTSIDE_WINDOW_OFFSET)), true);
    },
  );

  test(
    "AC-R21.03 — a range of exactly 62 days is accepted",
    { tag: ["@reporting", "@ac-R21"] },
    async ({ page }) => {
      await openSaleHaulage(page);
      const request = waitForReportRequest(
        page,
        (url) => url.searchParams.get("date_from") === earliestAllowed,
      );

      await pickRange(page, earliestAllowed, toIso(today));

      const params = new URL((await request).url()).searchParams;
      expect(params.get("date_to")).toBe(toIso(today));
      // Export is enabled only once rows are back, so this is not satisfied by the loading state.
      await expect(exportButton(page)).toBeEnabled({ timeout: DATA_TIMEOUT_MS });
      await expect(page.getByText(RANGE_LIMIT_ERROR).first()).toBeHidden();
    },
  );

  test(
    "AC-R21.04 — a one-day range is accepted",
    { tag: ["@reporting", "@ac-R21"] },
    async ({ page }) => {
      const day = toIso(shiftDays(today, SHORT_RANGE_END_OFFSET));
      await openSaleHaulage(page);
      const request = waitForReportRequest(
        page,
        (url) =>
          url.searchParams.get("date_from") === day && url.searchParams.get("date_to") === day,
      );

      await pickRange(page, day, day);

      await request;
      // Seed scenario S6 puts a row on day 1.
      await expect(exportButton(page)).toBeEnabled({ timeout: DATA_TIMEOUT_MS });
      await expect(page.getByText(DATE_ORDER_ERROR).first()).toBeHidden();
    },
  );

  test(
    "AC-R21.05 — an end date before the start date shows the validation message",
    { tag: ["@reporting", "@ac-R21"] },
    async ({ page }) => {
      await openSaleHaulage(page);

      await pickRange(
        page,
        toIso(shiftDays(today, REVERSED_START_OFFSET)),
        toIso(shiftDays(today, REVERSED_END_OFFSET)),
      );

      // The picker banner and the presenter toast both carry this text.
      await expect(page.getByText(DATE_ORDER_ERROR).first()).toBeVisible();
    },
  );

  test(
    "AC-R21.06 — a day without transactions shows the empty message",
    { tag: ["@reporting", "@ac-R21", "@needs-data"] },
    async ({ page }) => {
      await openSaleHaulage(page);
      // The default range has seed rows, so Export enables only once its response has landed.
      // Changing the date earlier lets that slower response overwrite the new range with stale rows.
      await expect(exportButton(page)).toBeEnabled({ timeout: DATA_TIMEOUT_MS });

      const emptyDay = toIso(shiftDays(today, EMPTY_DAY_OFFSET));

      await pickRange(page, emptyDay, emptyDay);

      await expect(emptyState(page)).toBeVisible({ timeout: DATA_TIMEOUT_MS });
      await expect(datePopover(page)).toBeHidden();
    },
  );

  test(
    "AC-R20.01 — one customer hides the customer column",
    { tag: ["@reporting", "@ac-R20", "@needs-data"] },
    async ({ page }) => {
      await openSaleHaulage(page);
      const request = waitForReportRequest(
        page,
        (url) => url.searchParams.getAll("customer_id").length === 1,
      );

      await selectNthOption(page, "nama-pelanggan", FIRST_OPTION);
      await closeFilter(page, "nama-pelanggan");

      await request;
      await expect(columnHeader(page, "Nama Pelanggan")).toBeHidden();
      await expect(filterContainer(page, "nama-pelanggan")).toContainText(SINGLE_VALUE_MARK);
    },
  );

  test(
    "AC-R20.02 — several customers keep the customer column",
    { tag: ["@reporting", "@ac-R20", "@needs-data"] },
    async ({ page }) => {
      await openSaleHaulage(page);
      // Let the default-range response land first so it cannot overwrite the widened range.
      await expect(exportButton(page)).toBeEnabled({ timeout: DATA_TIMEOUT_MS });
      // Early in the month the default range lists only two customers, and picking every listed
      // option collapses to "Semua" (FE-S5-03), so widen the window first.
      await pickRange(page, earliestAllowed, toIso(today));
      await filterTrigger(page, "nama-pelanggan").click();
      const options = filterPopover(page, "nama-pelanggan").getByTestId("filter-option");
      // The list refreshes once the wider range loads; wait for it before picking.
      await expect.poll(() => options.count()).toBeGreaterThan(MULTI_SELECT_COUNT);
      const request = waitForReportRequest(
        page,
        (url) => url.searchParams.getAll("customer_id").length === MULTI_SELECT_COUNT,
      );

      await options.nth(FIRST_OPTION).click();
      // The trigger toggles the popover, so the second pick clicks inside the already-open list.
      await options.nth(SECOND_OPTION).click();
      await closeFilter(page, "nama-pelanggan");

      await request;
      await expect(columnHeader(page, "Nama Pelanggan")).toBeVisible();
      await expect(filterContainer(page, "nama-pelanggan")).not.toContainText(SINGLE_VALUE_MARK);
    },
  );

  test(
    "AC-R22.04 — origin is selectable while the customer is 'Semua', deeper filters wait for their parent",
    { tag: ["@reporting", "@ac-R22"] },
    async ({ page }) => {
      await openSaleHaulage(page);

      await expect(filterTrigger(page, "lokasi-asal")).toBeEnabled();
      await expect(filterTrigger(page, "lokasi-tujuan")).toBeDisabled();
      await expect(filterTrigger(page, "jenis-kendaraan")).toBeDisabled();
    },
  );

  test(
    "AC-R22.04 — an origin chosen without a customer enables the destination and narrows its options",
    { tag: ["@reporting", "@ac-R22", "@needs-data"] },
    async ({ page }) => {
      await openSaleHaulage(page);
      await selectNthOption(page, "lokasi-asal", FIRST_OPTION);
      await closeFilter(page, "lokasi-asal");
      await expect(filterTrigger(page, "lokasi-tujuan")).toBeEnabled();
      const destinationOptions = page.waitForResponse(
        (response) =>
          response.url().includes("/reporting/sale-haulage/filter-options") &&
          response.url().includes("filter=destination") &&
          response.status() === 200,
        { timeout: DATA_TIMEOUT_MS },
      );

      await filterTrigger(page, "lokasi-tujuan").click();

      const params = new URL((await destinationOptions).url()).searchParams;
      expect(params.getAll("origin_id")).toHaveLength(1);
      expect(params.has("customer_id")).toBe(false);
      await closeFilter(page, "lokasi-tujuan");
    },
  );

  test(
    "AC-R22.04 — a child selection never narrows the customer options",
    { tag: ["@reporting", "@ac-R22", "@needs-data"] },
    async ({ page }) => {
      await openSaleHaulage(page);
      await selectNthOption(page, "lokasi-asal", FIRST_OPTION);
      await closeFilter(page, "lokasi-asal");
      const customerOptions = page.waitForResponse(
        (response) =>
          response.url().includes("/reporting/sale-haulage/filter-options") &&
          response.url().includes("filter=customer") &&
          response.status() === 200,
        { timeout: DATA_TIMEOUT_MS },
      );

      await filterTrigger(page, "nama-pelanggan").click();

      const params = new URL((await customerOptions).url()).searchParams;
      expect(params.has("origin_id")).toBe(false);
      expect(params.has("destination_id")).toBe(false);
      await closeFilter(page, "nama-pelanggan");
    },
  );

  test(
    "AC-R22.01 — choosing the customer resets an origin that was chosen first",
    { tag: ["@reporting", "@ac-R22", "@needs-data"] },
    async ({ page }) => {
      await openSaleHaulage(page);
      await selectNthOption(page, "lokasi-asal", FIRST_OPTION);
      await closeFilter(page, "lokasi-asal");
      await expect(filterContainer(page, "lokasi-asal")).toContainText(SINGLE_VALUE_MARK);
      const request = waitForReportRequest(page, (url) => !url.searchParams.has("origin_id"));

      // The customer pick may collapse to "Semua" when it is the only listed option; the
      // origin is reset either way.
      await selectNthOption(page, "nama-pelanggan", FIRST_OPTION);
      await closeFilter(page, "nama-pelanggan");

      await request;
      await expect(filterContainer(page, "lokasi-asal")).not.toContainText(SINGLE_VALUE_MARK);
    },
  );

  test(
    "AC-R22.01 — changing the date resets customer, origin and destination",
    { tag: ["@reporting", "@ac-R22", "@needs-data"] },
    async ({ page }) => {
      const newFrom = toIso(shiftDays(today, SHORT_RANGE_START_OFFSET));
      const newTo = toIso(shiftDays(today, SHORT_RANGE_END_OFFSET));
      await openSaleHaulage(page);
      for (const slug of CASCADE_SLUGS) {
        await selectNthOption(page, slug, FIRST_OPTION);
        await closeFilter(page, slug);
      }
      await expect(filterContainer(page, "lokasi-tujuan")).toContainText(SINGLE_VALUE_MARK);
      const request = waitForReportRequest(
        page,
        (url) =>
          url.searchParams.get("date_from") === newFrom && !url.searchParams.has("customer_id"),
      );

      await pickRange(page, newFrom, newTo);

      await request;
      for (const slug of CASCADE_SLUGS) {
        await expect(filterContainer(page, slug)).not.toContainText(SINGLE_VALUE_MARK);
      }
      await expect(filterTrigger(page, "lokasi-tujuan")).toBeDisabled();
    },
  );
});
