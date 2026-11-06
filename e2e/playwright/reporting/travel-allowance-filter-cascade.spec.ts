import { test, expect } from "@playwright/test";
import { AUTH_FILES } from "../helpers/roles";
import { filterTrigger, filterPopover, filterContainer, closeFilter } from "../helpers/reporting";

/**
 * E2E test verifying US-30 / AC-R28.06 (Rekapitulasi Uang Jalan Cascading Filter):
 * 1. Login as Super Admin on `/reporting/travel-allowance`.
 * 2. Every filter is selectable while its parents are "Semua".
 * 3. Each dropdown narrows its options by every other selected filter, in either direction.
 *
 * Scenarios:
 * - Driver then origin: "Jenis Kendaraan" and "Lokasi Tujuan" options are narrowed by the
 *   driver and "Lokasi Asal" (passes driver_id and origin_id).
 * - Destination first: "Lokasi Asal" and "Nama Sopir" options are narrowed by the destination.
 *   The destination stays selected until a parent (driver or origin) is chosen, which resets it.
 */
const SINGLE_VALUE_MARK = "(SATU)";
const FILTER_OPTIONS_PATH = "/reporting/travel-allowance/filter-options";
const OPTIONS_TIMEOUT_MS = 70_000;

test.describe("Rekapitulasi Uang Jalan — Cascading Filter Verification", () => {
  test.use({ storageState: AUTH_FILES.superAdmin });
  test.setTimeout(180_000);

  test("AC-R28.06 — Dropdown Jenis Kendaraan dan Lokasi Tujuan terfilter sesuai inputan Lokasi Asal", async ({
    page,
  }) => {
    // 1. Navigate to /reporting/travel-allowance
    await page.goto("/reporting/travel-allowance");
    await expect(page.getByText("REKAPITULASI UANG JALAN")).toBeVisible({ timeout: 45_000 });

    // Initial check: every filter is selectable while its parents are "Semua"
    const driverTrigger = filterTrigger(page, "nama-sopir");
    const vehicleTrigger = filterTrigger(page, "jenis-kendaraan");
    const originTrigger = filterTrigger(page, "lokasi-asal");
    const destinationTrigger = filterTrigger(page, "lokasi-tujuan");

    await expect(driverTrigger).toBeVisible();
    await expect(driverTrigger).toBeEnabled();
    await expect(vehicleTrigger).toBeEnabled();
    await expect(originTrigger).toBeEnabled();
    await expect(destinationTrigger).toBeEnabled();

    // 2. Open "Nama Sopir" filter dropdown
    const driverOptionsPromise = page.waitForResponse(
      (response) =>
        response.url().includes(FILTER_OPTIONS_PATH) &&
        response.url().includes("filter=driver") &&
        response.status() === 200,
      { timeout: OPTIONS_TIMEOUT_MS },
    );
    await driverTrigger.click();

    const driverRes = await driverOptionsPromise;
    const driverJson = await driverRes.json();
    expect(driverJson.data.length).toBeGreaterThan(0);

    // Select the first driver option
    const firstDriverOption = filterPopover(page, "nama-sopir")
      .getByTestId("filter-option")
      .first();
    await expect(firstDriverOption).toBeVisible();
    await firstDriverOption.click();

    // Close driver popover
    await closeFilter(page, "nama-sopir");

    // 3. Picking the driver does not change which filters are selectable
    await expect(vehicleTrigger).toBeEnabled();
    await expect(originTrigger).toBeEnabled();
    await expect(destinationTrigger).toBeEnabled();

    // 4. Open Lokasi Asal dropdown and select an origin
    const originOptionsPromise = page.waitForResponse(
      (response) =>
        response.url().includes(FILTER_OPTIONS_PATH) &&
        response.url().includes("filter=origin") &&
        response.status() === 200,
      { timeout: OPTIONS_TIMEOUT_MS },
    );
    await originTrigger.click();

    const originRes = await originOptionsPromise;
    const originJson = await originRes.json();
    expect(originJson.data.length).toBeGreaterThan(0);

    const firstOriginOption = filterPopover(page, "lokasi-asal")
      .getByTestId("filter-option")
      .first();
    await expect(firstOriginOption).toBeVisible();
    await firstOriginOption.click();

    // Close origin popover
    await closeFilter(page, "lokasi-asal");

    // 5. Open "Jenis Kendaraan" dropdown and verify request includes driver_id and origin_id
    const vehicleOptionsPromise = page.waitForResponse(
      (response) =>
        response.url().includes(FILTER_OPTIONS_PATH) &&
        response.url().includes("filter=vehicle_category") &&
        response.status() === 200,
      { timeout: OPTIONS_TIMEOUT_MS },
    );
    await vehicleTrigger.click();

    const vehicleRes = await vehicleOptionsPromise;
    const vehicleReqUrl = new URL(vehicleRes.url());

    // Verify request URL includes driver_id and origin_id
    expect(vehicleReqUrl.searchParams.getAll("driver_id").length).toBeGreaterThan(0);
    expect(vehicleReqUrl.searchParams.getAll("origin_id").length).toBeGreaterThan(0);

    const vehicleJson = await vehicleRes.json();
    expect(vehicleJson.success).toBe(true);
    expect(vehicleJson.data.length).toBeGreaterThan(0);

    // Verify popover shows the filtered vehicle category options
    const vehiclePopover = filterPopover(page, "jenis-kendaraan");
    await expect(vehiclePopover).toBeVisible();
    const vehicleOptions = vehiclePopover.getByTestId("filter-option");
    await expect(vehicleOptions.first()).toBeVisible();

    await closeFilter(page, "jenis-kendaraan");

    // 6. Open Lokasi Tujuan dropdown and verify it requests with driver_id and origin_id
    const destOptionsPromise = page.waitForResponse(
      (response) =>
        response.url().includes(FILTER_OPTIONS_PATH) &&
        response.url().includes("filter=destination") &&
        response.status() === 200,
      { timeout: OPTIONS_TIMEOUT_MS },
    );
    await destinationTrigger.click();

    const destRes = await destOptionsPromise;
    const destReqUrl = new URL(destRes.url());
    expect(destReqUrl.searchParams.getAll("driver_id").length).toBeGreaterThan(0);
    expect(destReqUrl.searchParams.getAll("origin_id").length).toBeGreaterThan(0);
    const destJson = await destRes.json();
    expect(destJson.success).toBe(true);

    await closeFilter(page, "lokasi-tujuan");
  });

  test("AC-R28.06 — Lokasi Tujuan yang dipilih lebih dulu mempersempit Lokasi Asal dan Nama Sopir, lalu ter-reset saat induknya dipilih", async ({
    page,
  }) => {
    await page.goto("/reporting/travel-allowance");
    await expect(page.getByText("REKAPITULASI UANG JALAN")).toBeVisible({ timeout: 45_000 });

    const driverTrigger = filterTrigger(page, "nama-sopir");
    const originTrigger = filterTrigger(page, "lokasi-asal");
    const destinationTrigger = filterTrigger(page, "lokasi-tujuan");

    // 1. Pick a destination while driver and origin are still "Semua"
    const destOptionsPromise = page.waitForResponse(
      (response) =>
        response.url().includes(FILTER_OPTIONS_PATH) &&
        response.url().includes("filter=destination") &&
        response.status() === 200,
      { timeout: OPTIONS_TIMEOUT_MS },
    );
    await destinationTrigger.click();

    const destReqUrl = new URL((await destOptionsPromise).url());
    expect(destReqUrl.searchParams.has("driver_id")).toBe(false);
    expect(destReqUrl.searchParams.has("origin_id")).toBe(false);

    // Picking every listed option collapses to "Semua", so the list needs more than one option.
    const destOptions = filterPopover(page, "lokasi-tujuan").getByTestId("filter-option");
    await expect.poll(() => destOptions.count()).toBeGreaterThan(1);
    await destOptions.first().click();
    await closeFilter(page, "lokasi-tujuan");
    await expect(filterContainer(page, "lokasi-tujuan")).toContainText(SINGLE_VALUE_MARK);

    // 2. Lokasi Asal options are narrowed by the destination, without a driver
    const originOptionsPromise = page.waitForResponse(
      (response) =>
        response.url().includes(FILTER_OPTIONS_PATH) &&
        response.url().includes("filter=origin") &&
        response.status() === 200,
      { timeout: OPTIONS_TIMEOUT_MS },
    );
    await originTrigger.click();

    const originReqUrl = new URL((await originOptionsPromise).url());
    expect(originReqUrl.searchParams.getAll("destination_id")).toHaveLength(1);
    expect(originReqUrl.searchParams.has("driver_id")).toBe(false);
    await closeFilter(page, "lokasi-asal");

    // 3. Nama Sopir options are narrowed by the destination as well
    const driverOptionsPromise = page.waitForResponse(
      (response) =>
        response.url().includes(FILTER_OPTIONS_PATH) &&
        response.url().includes("filter=driver") &&
        response.status() === 200,
      { timeout: OPTIONS_TIMEOUT_MS },
    );
    await driverTrigger.click();

    const driverReqUrl = new URL((await driverOptionsPromise).url());
    expect(driverReqUrl.searchParams.getAll("destination_id")).toHaveLength(1);

    // The destination stays selected until a parent is chosen
    await expect(filterContainer(page, "lokasi-tujuan")).toContainText(SINGLE_VALUE_MARK);

    // 4. Choosing the driver (a parent) resets the destination chosen first. The pick may
    // collapse to "Semua" when it is the only listed option; the reset happens either way.
    const firstDriverOption = filterPopover(page, "nama-sopir")
      .getByTestId("filter-option")
      .first();
    await expect(firstDriverOption).toBeVisible();
    await firstDriverOption.click();
    await closeFilter(page, "nama-sopir");
    await expect(filterContainer(page, "lokasi-tujuan")).not.toContainText(SINGLE_VALUE_MARK);
  });
});
