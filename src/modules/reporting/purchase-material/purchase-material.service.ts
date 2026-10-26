import { REPORT_PAGE_SIZE } from "../reporting.schema";
import { stripDeletedSuffix } from "@/lib/utils";
import { validateDateWindow } from "../reporting-date";
import { reportingRepository } from "../reporting.repository";
import { ALL_PURCHASE_MATERIAL_COLUMNS } from "./purchase-material.schema";
import type {
  PurchaseMaterialQueryInput,
  PurchaseMaterialResponse,
  PurchaseMaterialRow,
} from "./purchase-material.schema";

export function computePurchaseMaterialVisibleColumns(filters: {
  origin_id?: string[] | undefined;
  material_id?: string[] | undefined;
}): string[] {
  const hidden = new Set<string>();

  if (filters.origin_id && filters.origin_id.length === 1) {
    hidden.add("nama_pemasok");
  }
  if (filters.material_id && filters.material_id.length === 1) {
    hidden.add("nama_material");
  }

  return ALL_PURCHASE_MATERIAL_COLUMNS.filter((col) => !hidden.has(col));
}

export async function purchaseMaterialService(
  input: PurchaseMaterialQueryInput,
): Promise<PurchaseMaterialResponse> {
  // 1. Validate date window (62 days max span, end not before start, last 62 days bound)
  validateDateWindow(input.date_from, input.date_to);

  const page = input.page ?? 1;
  const limit = REPORT_PAGE_SIZE;

  // 2. Fetch page rows and totals in parallel
  const [rows, aggregates] = await Promise.all([
    reportingRepository.findPurchaseMaterialRows(input),
    reportingRepository.countAndSumPurchaseMaterial(input),
  ]);

  // 3. Compute visible columns according to MRTM auto-hide rules
  const visibleColumns = computePurchaseMaterialVisibleColumns({
    origin_id: input.origin_id,
    material_id: input.material_id,
  });

  // 4. Map DB rows to response rows
  const data: PurchaseMaterialRow[] = rows.map((row, idx) => {
    const rowNumber = (page - 1) * limit + idx + 1;
    return {
      no: rowNumber,
      tanggal: row.orderDate,
      nama_pemasok: stripDeletedSuffix(row.originLocationName) || "-",
      no_do_bds: row.deliveryOrderNumber || "-",
      no_sj_bds: row.deliveryNoteNumber,
      nopol: row.plateNumber,
      nama_material: stripDeletedSuffix(row.materialName) || "-",
      qty_ton: row.loadingVolumeTons !== null ? Number(row.loadingVolumeTons).toFixed(3) : "-",
      qty_m3: row.loadingVolumeM3 !== null ? Number(row.loadingVolumeM3).toFixed(3) : "-",
      harsat: null,
      dpp: null,
      ppn: null,
      total: null,
    };
  });

  return {
    success: true,
    data,
    meta: {
      page,
      limit,
      total: aggregates.totalCount,
    },
    totals: {
      qty_ton: Number(aggregates.sumQtyTon).toFixed(3),
      qty_m3: Number(aggregates.sumQtyM3).toFixed(3),
      dpp: null,
      ppn: null,
      total: null,
    },
    visible_columns: visibleColumns,
  };
}
