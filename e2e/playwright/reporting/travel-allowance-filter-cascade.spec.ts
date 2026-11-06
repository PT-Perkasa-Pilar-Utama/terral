import { test, expect } from "@playwright/test";
import { AUTH_FILES } from "../helpers/roles";
import { filterTrigger, filterPopover, closeFilter } from "../helpers/reporting";

/**
 * E2E test verifying US-30 / AC-R28.06 (Rekapitulasi Uang Jalan Cascading Filter):
 * 1. Login as Super Admin on `/reporting/travel-allowance`.
 * 2. "Jenis Kendaraan" and "Lokasi Asal" are siblings under "Nama Sopir" and are selectable
 *    while the driver is "Semua"; "Lokasi Tujuan" waits for "Lokasi Asal".
 * 3. Options narrow top-down only:
 *    - "Lokasi Tujuan" is narrowed by the driver and "Lokasi Asal".
 *    - "Jenis Kendaraan" and "Lokasi Asal" never narrow each other.
 *    - "Nama Sopir" is never narrowed by a child selection.
 */
const FILTER_OPTIONS_PATH = "/reporting/travel-allowance/filter-options";
const OPTIONS_TIMEOUT_MS = 70_000;

test.describe("Rekapitulasi Uang Jalan — Cascading Filter Verification", () => {
  test.use({ storageState: AUTH_FILES.superAdmin });
  test.setTimeout(180_000);

  test("AC-R28.06 — Lokasi Tujuan terfilter oleh Lokasi Asal, Jenis Kendaraan tidak terfilter oleh Lokasi Asal", async ({
    page,
  }) => {
    // 1. Navigate to /reporting/travel-allowance
    await page.goto("/reporting/travel-allowance");
    await expect(page.getByText("REKAPITULASI UANG JALAN")).toBeVisible({ timeout: 45_000 });

    // Initial check: Jenis Kendaraan and Lokasi Asal are open, Lokasi Tujuan waits for Lokasi Asal
    const driverTrigger = filterTrigger(page, "nama-sopir");
    const vehicleTrigger = filterTrigger(page, "jenis-kendaraan");
    const originTrigger = filterTrigger(page, "lokasi-asal");
    const destinationTrigger = filterTrigger(page, "lokasi-tujuan");

    await expect(driverTrigger).toBeVisible();
    await expect(driverTrigger).toBeEnabled();
    await expect(vehicleTrigger).toBeEnabled();
    await expect(originTrigger).toBeEnabled();
    await expect(destinationTrigger).toBeDisabled();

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

    // 3. Picking the driver keeps the same gating: Lokasi Tujuan still waits for Lokasi Asal
    await expect(vehicleTrigger).toBeEnabled();
    await expect(originTrigger).toBeEnabled();
    await expect(destinationTrigger).toBeDisabled();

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

    // 5. Verify Lokasi Tujuan is now enabled
    await expect(destinationTrigger).toBeEnabled();

    // 6. Open "Jenis Kendaraan" dropdown: narrowed by the driver, never by Lokasi Asal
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

    expect(vehicleReqUrl.searchParams.getAll("driver_id").length).toBeGreaterThan(0);
    expect(vehicleReqUrl.searchParams.has("origin_id")).toBe(false);

    const vehicleJson = await vehicleRes.json();
    expect(vehicleJson.success).toBe(true);
    expect(vehicleJson.data.length).toBeGreaterThan(0);

    // Verify popover shows the vehicle category options
    const vehiclePopover = filterPopover(page, "jenis-kendaraan");
    await expect(vehiclePopover).toBeVisible();
    const vehicleOptions = vehiclePopover.getByTestId("filter-option");
    await expect(vehicleOptions.first()).toBeVisible();

    await closeFilter(page, "jenis-kendaraan");

    // 7. Open Lokasi Tujuan dropdown and verify it requests with driver_id and origin_id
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
    expect(destReqUrl.searchParams.has("vehicle_category_id")).toBe(false);
    const destJson = await destRes.json();
    expect(destJson.success).toBe(true);

    await closeFilter(page, "lokasi-tujuan");
  });

  test("AC-R28.06 — Nama Sopir dan Jenis Kendaraan tidak terfilter oleh Lokasi Asal yang dipilih lebih dulu", async ({
    page,
  }) => {
    await page.goto("/reporting/travel-allowance");
    await expect(page.getByText("REKAPITULASI UANG JALAN")).toBeVisible({ timeout: 45_000 });

    const driverTrigger = filterTrigger(page, "nama-sopir");
    const vehicleTrigger = filterTrigger(page, "jenis-kendaraan");
    const originTrigger = filterTrigger(page, "lokasi-asal");

    // 1. Pick an origin while the driver is still "Semua"
    const originOptionsPromise = page.waitForResponse(
      (response) =>
        response.url().includes(FILTER_OPTIONS_PATH) &&
        response.url().includes("filter=origin") &&
        response.status() === 200,
      { timeout: OPTIONS_TIMEOUT_MS },
    );
    await originTrigger.click();

    const originReqUrl = new URL((await originOptionsPromise).url());
    expect(originReqUrl.searchParams.has("driver_id")).toBe(false);

    // Picking every listed option collapses to "Semua", so the list needs more than one option.
    const originOptions = filterPopover(page, "lokasi-asal").getByTestId("filter-option");
    await expect.poll(() => originOptions.count()).toBeGreaterThan(1);
    await originOptions.first().click();
    await closeFilter(page, "lokasi-asal");

    // 2. Nama Sopir options are not narrowed by the origin
    const driverOptionsPromise = page.waitForResponse(
      (response) =>
        response.url().includes(FILTER_OPTIONS_PATH) &&
        response.url().includes("filter=driver") &&
        response.status() === 200,
      { timeout: OPTIONS_TIMEOUT_MS },
    );
    await driverTrigger.click();

    const driverReqUrl = new URL((await driverOptionsPromise).url());
    expect(driverReqUrl.searchParams.has("origin_id")).toBe(false);
    await closeFilter(page, "nama-sopir");

    // 3. Jenis Kendaraan options are not narrowed by the origin either
    const vehicleOptionsPromise = page.waitForResponse(
      (response) =>
        response.url().includes(FILTER_OPTIONS_PATH) &&
        response.url().includes("filter=vehicle_category") &&
        response.status() === 200,
      { timeout: OPTIONS_TIMEOUT_MS },
    );
    await vehicleTrigger.click();

    const vehicleReqUrl = new URL((await vehicleOptionsPromise).url());
    expect(vehicleReqUrl.searchParams.has("origin_id")).toBe(false);
    expect(vehicleReqUrl.searchParams.has("driver_id")).toBe(false);
    await closeFilter(page, "jenis-kendaraan");
  });
});
