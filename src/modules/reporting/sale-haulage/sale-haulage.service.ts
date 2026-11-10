import { REPORT_PAGE_SIZE } from "../reporting.schema";
import { stripDeletedSuffix } from "@/lib/utils";
import { validateDateWindow } from "../reporting-date";
import { loadMinusUnload } from "../reporting-quantity";
import { reportingRepository } from "../reporting.repository";
import { ALL_SALE_HAULAGE_COLUMNS } from "./sale-haulage.schema";
import type {
  QuantityType,
  SaleHaulageQueryInput,
  SaleHaulageResponse,
  SaleHaulageRow,
  SaleHaulageTotals,
} from "./sale-haulage.schema";

export function computeSaleHaulageVisibleColumns(filters: {
  customer_id?: string[] | undefined;
  origin_id?: string[] | undefined;
  destination_id?: string[] | undefined;
  quantity_type?: QuantityType | undefined;
}): string[] {
  const hidden = new Set<string>();

  // 1. Column auto-hide by filter counts (MRTM TRM_HID_017 to TRM_HID_023)
  if (filters.customer_id && filters.customer_id.length === 1) {
    hidden.add("nama_pelanggan");
  }
  if (filters.origin_id && filters.origin_id.length === 1) {
    hidden.add("asal");
  }
  if (filters.destination_id && filters.destination_id.length === 1) {
    hidden.add("tujuan");
  }

  // 2. Quantity group auto-hide by quantity_type (AC-R22.08, AC-R24.07)
  const qType = filters.quantity_type ?? "all";
  if (qType === "loading") {
    hidden.add("qty_unloading_ton");
    hidden.add("qty_unloading_m3");
    hidden.add("selisih_ton");
    hidden.add("selisih_m3");
  } else if (qType === "unloading") {
    hidden.add("qty_loading_ton");
    hidden.add("qty_loading_m3");
    hidden.add("selisih_ton");
    hidden.add("selisih_m3");
  }

  return ALL_SALE_HAULAGE_COLUMNS.filter((col) => !hidden.has(col));
}

export async function saleHaulageService(
  input: SaleHaulageQueryInput,
): Promise<SaleHaulageResponse> {
  // 1. Validate date window (62 days max span, end not before start, last 62 days bound)
  validateDateWindow(input.date_from, input.date_to);

  const page = input.page ?? 1;
  const limit = REPORT_PAGE_SIZE;

  // 2. Fetch page rows and totals in parallel
  const [rows, aggregates] = await Promise.all([
    reportingRepository.findSaleHaulageRows(input),
    reportingRepository.countAndSumSaleHaulage(input),
  ]);

  // 3. Compute visible columns according to MRTM auto-hide & quantity_type rules
  const visibleColumns = computeSaleHaulageVisibleColumns({
    customer_id: input.customer_id,
    origin_id: input.origin_id,
    destination_id: input.destination_id,
    quantity_type: input.quantity_type,
  });

  // 4. Map DB rows to response rows
  const data: SaleHaulageRow[] = rows.map((row, idx) => {
    const rowNumber = (page - 1) * limit + idx + 1;
    return {
      no: rowNumber,
      tanggal: row.orderDate,
      nama_pelanggan: stripDeletedSuffix(row.customerName) || "-",
      asal: stripDeletedSuffix(row.originName) || "-",
      tujuan: stripDeletedSuffix(row.destinationName) || "-",
      no_sj_bds: row.deliveryNoteNumber,
      nopol: row.plateNumber,
      nama_material: stripDeletedSuffix(row.materialName) || "-",
      qty_loading_ton:
        row.loadingVolumeTons !== null ? Number(row.loadingVolumeTons).toFixed(3) : "-",
      qty_loading_m3: row.loadingVolumeM3 !== null ? Number(row.loadingVolumeM3).toFixed(3) : "-",
      qty_unloading_ton:
        row.unloadingVolumeTons !== null ? Number(row.unloadingVolumeTons).toFixed(3) : "-",
      qty_unloading_m3:
        row.unloadingVolumeM3 !== null ? Number(row.unloadingVolumeM3).toFixed(3) : "-",
      selisih_ton:
        row.volumeDifferenceTons !== null
          ? loadMinusUnload(Number(row.volumeDifferenceTons)).toFixed(3)
          : "-",
      selisih_m3:
        row.volumeDifferenceM3 !== null
          ? loadMinusUnload(Number(row.volumeDifferenceM3)).toFixed(3)
          : "-",
      harsat: null,
      dpp: null,
      ppn: null,
      total: null,
    };
  });

  // 5. Calculate totals only for visible quantity groups
  const qType = input.quantity_type ?? "all";
  const showLoading = qType === "all" || qType === "loading";
  const showUnloading = qType === "all" || qType === "unloading";
  const showSelisih = qType === "all";

  const totals: SaleHaulageTotals = {
    qty_loading_ton: showLoading ? Number(aggregates.sumLoadingTon).toFixed(3) : null,
    qty_loading_m3: showLoading ? Number(aggregates.sumLoadingM3).toFixed(3) : null,
    qty_unloading_ton: showUnloading ? Number(aggregates.sumUnloadingTon).toFixed(3) : null,
    qty_unloading_m3: showUnloading ? Number(aggregates.sumUnloadingM3).toFixed(3) : null,
    selisih_ton: showSelisih ? loadMinusUnload(Number(aggregates.sumSelisihTon)).toFixed(3) : null,
    selisih_m3: showSelisih ? loadMinusUnload(Number(aggregates.sumSelisihM3)).toFixed(3) : null,
    dpp: null,
    ppn: null,
    total: null,
  };

  return {
    success: true,
    data,
    meta: {
      page,
      limit,
      total: aggregates.totalCount,
    },
    totals,
    visible_columns: visibleColumns,
  };
}
