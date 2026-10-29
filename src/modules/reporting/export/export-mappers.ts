import { stripDeletedSuffix } from "@/lib/utils";
import type {
  PurchaseHaulageDbRow,
  PurchaseMaterialDbRow,
  SaleMaterialDbRow,
  SaleHaulageDbRow,
  TravelAllowanceDbRow,
} from "../reporting.repository";
import { EMPTY_VALUE } from "./export-styles";
import type { ExportRow } from "./export-workbook.types";

// Rows carry real numbers (not pre-formatted strings) so the workbook can
// apply the template's number formats and SUM formulas. `null` renders as
// "-". Price columns stay null until a price source exists, matching the
// list endpoints.

function toNumberOrNull(value: string | null): number | null {
  if (value === null) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function displayName(value: string | null): string {
  return stripDeletedSuffix(value) || EMPTY_VALUE;
}

// The stored volume difference is unloading - loading (AC-08.05), but the
// report column is headed "SELISIH LOAD - UNLOAD" and the client template
// shows loading - unloading, so the export flips the sign (approved TL
// decision in PR #303; see 06-data-model.md §6.8). `0 - n` keeps a zero
// difference as +0 instead of -0.
function loadMinusUnload(storedDifference: string | null): number | null {
  const parsed = toNumberOrNull(storedDifference);
  return parsed === null ? null : 0 - parsed;
}

const NO_PRICE = { harsat: null, dpp: null, ppn: null, total: null } as const;

export function mapPurchaseHaulageRows(rows: PurchaseHaulageDbRow[]): ExportRow[] {
  return rows.map((r, idx) => ({
    no: idx + 1,
    tanggal: r.orderDate,
    nama_pemasok: displayName(r.supplierName),
    asal: displayName(r.originName),
    tujuan: displayName(r.destinationName),
    no_sj_bds: r.deliveryNoteNumber,
    nopol: r.plateNumber,
    nama_material: displayName(r.materialName),
    qty_ton: toNumberOrNull(r.unloadingVolumeTons),
    qty_m3: toNumberOrNull(r.unloadingVolumeM3),
    ...NO_PRICE,
  }));
}

export function mapPurchaseMaterialRows(rows: PurchaseMaterialDbRow[]): ExportRow[] {
  return rows.map((r, idx) => ({
    no: idx + 1,
    tanggal: r.orderDate,
    nama_pemasok: displayName(r.originLocationName),
    no_do_bds: r.deliveryOrderNumber || EMPTY_VALUE,
    no_sj_bds: r.deliveryNoteNumber,
    nopol: r.plateNumber,
    nama_material: displayName(r.materialName),
    qty_ton: toNumberOrNull(r.loadingVolumeTons),
    qty_m3: toNumberOrNull(r.loadingVolumeM3),
    ...NO_PRICE,
  }));
}

export function mapSaleMaterialRows(rows: SaleMaterialDbRow[]): ExportRow[] {
  return rows.map((r, idx) => ({
    no: idx + 1,
    tanggal: r.orderDate,
    nama_pelanggan: displayName(r.customerName),
    no_sj_bds: r.deliveryNoteNumber,
    nopol: r.plateNumber,
    nama_material: displayName(r.materialName),
    qty_ton: toNumberOrNull(r.unloadingVolumeTons),
    qty_m3: toNumberOrNull(r.unloadingVolumeM3),
    ...NO_PRICE,
  }));
}

export function mapSaleHaulageRows(rows: SaleHaulageDbRow[]): ExportRow[] {
  return rows.map((r, idx) => ({
    no: idx + 1,
    tanggal: r.orderDate,
    nama_pelanggan: displayName(r.customerName),
    asal: displayName(r.originName),
    tujuan: displayName(r.destinationName),
    no_sj_bds: r.deliveryNoteNumber,
    nopol: r.plateNumber,
    nama_material: displayName(r.materialName),
    qty_loading_ton: toNumberOrNull(r.loadingVolumeTons),
    qty_loading_m3: toNumberOrNull(r.loadingVolumeM3),
    qty_unloading_ton: toNumberOrNull(r.unloadingVolumeTons),
    qty_unloading_m3: toNumberOrNull(r.unloadingVolumeM3),
    selisih_ton: loadMinusUnload(r.volumeDifferenceTons),
    selisih_m3: loadMinusUnload(r.volumeDifferenceM3),
    ...NO_PRICE,
  }));
}

export function mapTravelAllowanceRows(rows: TravelAllowanceDbRow[]): ExportRow[] {
  return rows.map((r, idx) => ({
    no: idx + 1,
    tanggal: r.orderDate,
    nama_sopir: displayName(r.driverName),
    nopol: r.plateNumber,
    jenis_kendaraan: displayName(r.vehicleCategoryName),
    no_sj_bds: r.deliveryNoteNumber,
    nama_material: displayName(r.materialName),
    asal: displayName(r.originName),
    tujuan: displayName(r.destinationName),
    uang_jalan: toNumberOrNull(r.travelAllowanceAmount),
  }));
}
