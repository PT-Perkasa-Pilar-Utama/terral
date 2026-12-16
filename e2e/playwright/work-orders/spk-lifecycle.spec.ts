import { test, expect } from "@playwright/test";
import { selectAutocomplete, blurViaNeutralTap } from "../helpers/autocomplete";
import { AUTH_FILES } from "../helpers/roles";

/**
 * Converted from the Maestro flow "AC-01.03 to 01.11 — Full SPK creation
 * lifecycle", originally run as Fieldman1. Auth is handled via storageState
 * (see tests/auth.setup.ts) instead of a login runFlow at the top of this
 * test — this file pins it to the fieldman-1 account specifically, since
 * SPK creation is a field-worker action.
 */
test.describe("Work Orders (SPK)", () => {
  test.use({ storageState: AUTH_FILES.fieldman1 });

  test(
    "AC-01.03 to 01.11 — Full SPK creation lifecycle",
    {
      tag: ["@work-orders", "@ac-01"],
    },
    async ({ page }) => {
      await page.goto("/");

      await page.getByText("Buat SPK").click();

      await page
        .locator(
          'label:has-text("Jenis Order") ~ * select, label:has-text("Jenis Order") + * select',
        )
        .first()
        .selectOption("Trucking Only");

      // --- Customer ---
      // "beton" matches two seeded customers (FARIKA BETON, PT and
      // PIONIR BETON INDUSTRI, PT). The AC doc's own example keyword "PBI"
      // doesn't match any seeded customer name. Options render name-only
      // (hideCode), so we select by the visible name, not the CUST code.
      await selectAutocomplete(page, "Ketik nama pelanggan...", "beton", "FARIKA BETON, PT");

      // --- Origin ---
      // PLANT PBI CIKARANG (code PBI-PL01, not shown in the dropdown).
      await selectAutocomplete(page, "Ketik lokasi asal...", "CIKARANG", "PLANT PBI CIKARANG");

      // --- Destination ---
      // PLANT PBI JATIASIH (code PBI-PL03, not shown in the dropdown).
      // Deliberately a different plant from origin, since the AC doc's
      // "Cianjur"/"Ciawi" example doesn't exist in seed data.
      await selectAutocomplete(page, "Ketik lokasi tujuan...", "JATIASIH", "PLANT PBI JATIASIH");

      // --- Vehicle type ---
      await page
        .locator(
          'label:has-text("Kategori Kendaraan") ~ * select, label:has-text("Kategori Kendaraan") + * select',
        )
        .first()
        .selectOption("Internal");

      // --- Vehicle (plate number) ---
      // "F 8228 AH" verified against seed data (vehicleType=internal, matching
      // "Internal" selected above). Vehicles have no separate code field in
      // seed data (only plateNumber), so the dropdown item is plain text.
      // We pick the first option instead of matching a specific plate.
      const plateInput = page.getByPlaceholder("Ketik no. polisi kendaraan...");
      await expect(plateInput).toBeEnabled();
      await plateInput.click();
      await plateInput.fill("B"); // broad search for internal B-prefix plates
      const firstVehicleOption = page.locator("main").getByRole("listitem").first();
      await expect(firstVehicleOption).toBeVisible();
      await firstVehicleOption.click();
      await blurViaNeutralTap(page);

      // --- Driver ---
      // Pick first available driver — hardcoded codes become "ongoing" after each
      // test run and get excluded by the exclude_ongoing filter.
      const driverInput = page.getByPlaceholder("Ketik nama sopir...");
      await driverInput.click();
      await driverInput.fill("yu");
      const firstDriverOption = page.locator("main").getByRole("listitem").first();
      await expect(firstDriverOption).toBeVisible();
      await firstDriverOption.click();
      await blurViaNeutralTap(page);

      // --- Delivery note (surat jalan) number ---
      // NOTE: ux_work_orders_delivery_note has a UNIQUE constraint. The
      // original Maestro flow hardcoded "12345678", which fails on rerun
      // against a persistent DB (not a regression, just a collision). Using a
      // timestamp-based value instead so this test is repeatable without
      // needing a DB reset between runs.
      const deliveryNote = `SJ-${Date.now()}`;
      const deliveryNoteInput = page.getByPlaceholder("Ketik no. surat jalan...");
      await deliveryNoteInput.click();
      await deliveryNoteInput.fill(deliveryNote);

      await page.getByText("Simpan").click();
      await expect(page.getByText("SPK berhasil disimpan. Lanjut Kirim SPK")).toBeVisible();
      // FE-CR-05: Clear stays visible after Simpan so the saved draft can still be reset.
      await expect(page.getByRole("button", { name: "Clear" })).toBeVisible();

      // Wait for the "saved" toast to fully disappear before triggering Kirim.
      // Without this, the toast's fade-out can overlap with the Kirim click
      // (visually and/or in terms of pending UI state), causing the click to
      // land before the app has fully settled post-Simpan — resulting in
      // "SPK berhasil dikirim" never appearing (see AC-01.06/01.07 flake).
      await expect(page.getByText("SPK berhasil disimpan. Lanjut Kirim SPK")).not.toBeVisible();

      page.once("dialog", (dialog) => dialog.accept());
      await page.getByRole("button", { name: "Kirim" }).click();
      await expect(page.getByText("SPK berhasil dikirim")).toBeVisible();
      // FE-CR-05: Clear is hidden once the SPK has been submitted.
      await expect(page.getByRole("button", { name: "Clear" })).not.toBeVisible();

      // AC-01.08: "Cetak" becomes enabled after Kirim, while "Kembali" stays disabled.
      await expect(page.getByRole("button", { name: "Cetak" })).toBeVisible();
      const kembaliBtn = page.locator("button").filter({ hasText: /^Kembali$/ });
      await expect(kembaliBtn).toBeDisabled();

      // FE-CR-23: Cetak opens the print tab, this tab downloads the SPK PDF and then
      // returns to the Ongoing list.
      const popupPromise = page.waitForEvent("popup");
      const downloadPromise = page.waitForEvent("download");
      await page.getByRole("button", { name: "Cetak" }).click();
      await popupPromise;
      const download = await downloadPromise;
      expect(download.suggestedFilename()).toMatch(/^SPK-\d{6}-\d{4}-\d{4}-\d{2}-\d{2}\.pdf$/);
      await expect(page).toHaveURL(/\/work-orders\/ongoing/);

      await expect(page.getByText("WORK ORDER MANAGEMENT (SPK)")).toBeVisible();

      // AC-01.12: work_order_number format is YYMMDD-XXXX (see
      // WORK_ORDER_NUMBER_PATTERN in packages/shared/src/constants.ts).
      await expect(page.getByText(/\d{6}-\d{4}/).first()).toBeVisible();
    },
  );
});
