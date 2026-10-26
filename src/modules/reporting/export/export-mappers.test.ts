import { describe, it, expect } from "bun:test";
import { mapSaleHaulageRows } from "./export-mappers";
import type { SaleHaulageDbRow } from "../reporting.repository";

const SALE_HAULAGE_ROW: SaleHaulageDbRow = {
  id: "wo-1",
  orderDate: "2026-10-10",
  deliveryNoteNumber: "SJ-100",
  plateNumber: "B 5555 XYZ",
  customerName: "PT PELANGGAN",
  originName: "QUARRY A",
  destinationName: "BATCHING PLANT",
  materialName: null,
  loadingVolumeTons: "20.000",
  loadingVolumeM3: "15.000",
  unloadingVolumeTons: "19.500",
  unloadingVolumeM3: "14.500",
  volumeDifferenceTons: "0.500",
  volumeDifferenceM3: "0.500",
};

describe("Reporting: export row mappers", () => {
  it("shows '-' for a missing name and strips the soft-delete suffix from a name", () => {
    const [row] = mapSaleHaulageRows([
      { ...SALE_HAULAGE_ROW, customerName: "TBM_d_mrn192pt", originName: null },
    ]);

    expect(row?.nama_pelanggan).toBe("TBM");
    expect(row?.asal).toBe("-");
  });

  it("leaves a volume that is not a number empty instead of NaN", () => {
    const [row] = mapSaleHaulageRows([
      { ...SALE_HAULAGE_ROW, loadingVolumeTons: "n/a", loadingVolumeM3: null },
    ]);

    expect(row?.qty_loading_ton).toBeNull();
    expect(row?.qty_loading_m3).toBeNull();
  });

  it("writes SELISIH as loading minus unloading per client template, and a zero difference as +0", () => {
    const [flipped, zero] = mapSaleHaulageRows([
      { ...SALE_HAULAGE_ROW, volumeDifferenceTons: "1.000" },
      { ...SALE_HAULAGE_ROW, volumeDifferenceTons: "0.000" },
    ]);

    expect(flipped?.selisih_ton).toBe(-1);
    expect(Object.is(zero?.selisih_ton, 0)).toBe(true);
  });
});
