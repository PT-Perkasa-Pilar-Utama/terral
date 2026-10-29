import { REPORT_PAGE_SIZE } from "../reporting.schema";
import { stripDeletedSuffix } from "@/lib/utils";
import { validateDateWindow } from "../reporting-date";
import { reportingRepository } from "../reporting.repository";
import { ALL_PURCHASE_HAULAGE_COLUMNS } from "./purchase-haulage.schema";
import type {
  PurchaseHaulageQueryInput,
  PurchaseHaulageResponse,
  PurchaseHaulageRow,
} from "./purchase-haulage.schema";

export function computePurchaseHaulageVisibleColumns(filters: {
  supplier_id?: string[] | undefined;
  origin_id?: string[] | undefined;
  destination_id?: string[] | undefined;
}): string[] {
  const hidden = new Set<string>();

  if (filters.supplier_id && filters.supplier_id.length === 1) {
    hidden.add("nama_pemasok");
  }
  if (filters.origin_id && filters.origin_id.length === 1) {
    hidden.add("asal");
  }
  if (filters.destination_id && filters.destination_id.length === 1) {
    hidden.add("tujuan");
  }

  return ALL_PURCHASE_HAULAGE_COLUMNS.filter((col) => !hidden.has(col));
}

export async function purchaseHaulageService(
  input: PurchaseHaulageQueryInput,
): Promise<PurchaseHaulageResponse> {
  // 1. Validate date window (62 days max span, end not before start, last 62 days bound)
  validateDateWindow(input.date_from, input.date_to);

  const page = input.page ?? 1;
  const limit = REPORT_PAGE_SIZE;

  // 2. Fetch page rows and totals in parallel
  const [rows, aggregates] = await Promise.all([
    reportingRepository.findPurchaseHaulageRows(input),
    reportingRepository.countAndSumPurchaseHaulage(input),
  ]);

  // 3. Compute visible columns according to MRTM auto-hide rules
  const visibleColumns = computePurchaseHaulageVisibleColumns({
    supplier_id: input.supplier_id,
    origin_id: input.origin_id,
    destination_id: input.destination_id,
  });

  // 4. Map DB rows to response rows
  const data: PurchaseHaulageRow[] = rows.map((row, idx) => {
    const rowNumber = (page - 1) * limit + idx + 1;
    return {
      no: rowNumber,
      tanggal: row.orderDate,
      nama_pemasok: stripDeletedSuffix(row.supplierName) || "-",
      asal: stripDeletedSuffix(row.originName) || "-",
      tujuan: stripDeletedSuffix(row.destinationName) || "-",
      no_sj_bds: row.deliveryNoteNumber,
      nopol: row.plateNumber,
      nama_material: stripDeletedSuffix(row.materialName) || "-",
      qty_ton: row.unloadingVolumeTons !== null ? Number(row.unloadingVolumeTons).toFixed(3) : "-",
      qty_m3: row.unloadingVolumeM3 !== null ? Number(row.unloadingVolumeM3).toFixed(3) : "-",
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
