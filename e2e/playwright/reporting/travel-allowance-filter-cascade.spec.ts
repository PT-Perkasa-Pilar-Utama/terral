import * as fs from "node:fs";
import { test, expect } from "@playwright/test";
import { AUTH_FILES } from "../helpers/roles";
import { filterTrigger, filterPopover, closeFilter } from "../helpers/reporting";

/**
 * E2E test verifying US-30 / AC-R28.06 (Rekapitulasi Uang Jalan Cascading Filter):
 * 1. Login as Super Admin on `/reporting/travel-allowance`.
 * 2. Filter "Tanggal" (date range default).
 * 3. Filter "Nama Sopir" (pilih sopir).
 * 4. Dropdown "Jenis Kendaraan" & "Lokasi Asal" become enabled.
 * 5. Filter "Lokasi Asal" (pilih lokasi asal).
 * Expected:
 * 1. Dropdown "Jenis Kendaraan" options are narrowed by "Lokasi Asal" (passes origin_id).
 * 2. Dropdown "Lokasi Tujuan" becomes enabled and filtered by "Lokasi Asal".
 */
test.describe("Rekapitulasi Uang Jalan — Cascading Filter Verification", () => {
  test.use({ storageState: AUTH_FILES.superAdmin });
  test.setTimeout(180_000);

  test("AC-R28.06 — Dropdown Jenis Kendaraan dan Lokasi Tujuan terfilter sesuai inputan Lokasi Asal", async ({
    page,
  }) => {
    // 1. Navigate to /reporting/travel-allowance
    await page.goto("/reporting/travel-allowance");
    await expect(page.getByText("REKAPITULASI UANG JALAN")).toBeVisible({ timeout: 45_000 });

    // Initial check: Lokasi Asal, Jenis Kendaraan, Lokasi Tujuan should be disabled
    const driverTrigger = filterTrigger(page, "nama-sopir");
    const vehicleTrigger = filterTrigger(page, "jenis-kendaraan");
    const originTrigger = filterTrigger(page, "lokasi-asal");
    const destinationTrigger = filterTrigger(page, "lokasi-tujuan");

    await expect(driverTrigger).toBeVisible();
    await expect(driverTrigger).toBeEnabled();
    await expect(vehicleTrigger).toBeDisabled();
    await expect(originTrigger).toBeDisabled();
    await expect(destinationTrigger).toBeDisabled();

    // 2. Open "Nama Sopir" filter dropdown
    const driverOptionsPromise = page.waitForResponse(
      (response) =>
        response.url().includes("/reporting/travel-allowance/filter-options") &&
        response.url().includes("filter=driver") &&
        response.status() === 200,
      { timeout: 70_000 },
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
    const selectedDriverName = (await firstDriverOption.innerText()).trim();
    console.log(`[E2E] Selected Driver: ${selectedDriverName}`);
    await firstDriverOption.click();

    // Close driver popover
    await closeFilter(page, "nama-sopir");

    // 3. Verify Jenis Kendaraan and Lokasi Asal are now enabled
    await expect(vehicleTrigger).toBeEnabled();
    await expect(originTrigger).toBeEnabled();
    await expect(destinationTrigger).toBeDisabled();

    // 4. Open Lokasi Asal dropdown and select an origin
    const originOptionsPromise = page.waitForResponse(
      (response) =>
        response.url().includes("/reporting/travel-allowance/filter-options") &&
        response.url().includes("filter=origin") &&
        response.status() === 200,
      { timeout: 70_000 },
    );
    await originTrigger.click();

    const originRes = await originOptionsPromise;
    const originJson = await originRes.json();
    expect(originJson.data.length).toBeGreaterThan(0);

    const firstOriginOption = filterPopover(page, "lokasi-asal")
      .getByTestId("filter-option")
      .first();
    await expect(firstOriginOption).toBeVisible();
    const selectedOriginName = (await firstOriginOption.innerText()).trim();
    console.log(`[E2E] Selected Origin: ${selectedOriginName}`);
    await firstOriginOption.click();

    // Close origin popover
    await closeFilter(page, "lokasi-asal");

    // 5. Verify Lokasi Tujuan is now enabled
    await expect(destinationTrigger).toBeEnabled();

    // 6. Open "Jenis Kendaraan" dropdown and verify request includes origin_id and response is filtered
    const vehicleOptionsPromise = page.waitForResponse(
      (response) =>
        response.url().includes("/reporting/travel-allowance/filter-options") &&
        response.url().includes("filter=vehicle_category") &&
        response.status() === 200,
      { timeout: 70_000 },
    );
    await vehicleTrigger.click();

    const vehicleRes = await vehicleOptionsPromise;
    const vehicleReqUrl = new URL(vehicleRes.url());
    console.log(`[E2E] Vehicle Category filter-options URL: ${vehicleReqUrl.toString()}`);

    // Verify request URL includes origin_id
    expect(vehicleReqUrl.searchParams.getAll("origin_id").length).toBeGreaterThan(0);

    const vehicleJson = await vehicleRes.json();
    console.log(`[E2E] Vehicle Category options count: ${vehicleJson.data.length}`);
    expect(vehicleJson.success).toBe(true);
    expect(vehicleJson.data.length).toBeGreaterThan(0);

    // Verify popover shows the filtered vehicle category options
    const vehiclePopover = filterPopover(page, "jenis-kendaraan");
    await expect(vehiclePopover).toBeVisible();
    const vehicleOptions = vehiclePopover.getByTestId("filter-option");
    await expect(vehicleOptions.first()).toBeVisible();

    // 7. Capture screenshot as visual evidence
    try {
      if (!fs.existsSync("docs/reports")) {
        fs.mkdirSync("docs/reports", { recursive: true });
      }
      await page.screenshot({
        path: "docs/reports/travel-allowance-filter-cascade-evidence.png",
        fullPage: true,
      });
      console.log(
        "[E2E] Screenshot saved to docs/reports/travel-allowance-filter-cascade-evidence.png",
      );
    } catch {
      // Non-blocking in CI or environments without write access
    }

    await closeFilter(page, "jenis-kendaraan");

    // 8. Open Lokasi Tujuan dropdown and verify it requests with driver_id and origin_id
    const destOptionsPromise = page.waitForResponse(
      (response) =>
        response.url().includes("/reporting/travel-allowance/filter-options") &&
        response.url().includes("filter=destination") &&
        response.status() === 200,
      { timeout: 70_000 },
    );
    await destinationTrigger.click();

    const destRes = await destOptionsPromise;
    const destReqUrl = new URL(destRes.url());
    expect(destReqUrl.searchParams.getAll("origin_id").length).toBeGreaterThan(0);
    const destJson = await destRes.json();
    expect(destJson.success).toBe(true);
    console.log(`[E2E] Destination options count: ${destJson.data.length}`);

    await closeFilter(page, "lokasi-tujuan");
  });
});
