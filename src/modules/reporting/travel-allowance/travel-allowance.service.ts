import { REPORT_PAGE_SIZE } from "../reporting.schema";
import { stripDeletedSuffix } from "@/lib/utils";
import { validateDateWindow } from "../reporting-date";
import { reportingRepository } from "../reporting.repository";
import { ALL_TRAVEL_ALLOWANCE_COLUMNS } from "./travel-allowance.schema";
import type {
  TravelAllowanceQueryInput,
  TravelAllowanceResponse,
  TravelAllowanceRow,
  TravelAllowanceTotals,
} from "./travel-allowance.schema";

export function computeTravelAllowanceVisibleColumns(filters: {
  driver_id?: string[] | undefined;
  origin_id?: string[] | undefined;
  destination_id?: string[] | undefined;
  vehicle_category_id?: string[] | undefined;
}): string[] {
  const hidden = new Set<string>();

  // Column auto-hide by filter counts (MRTM TRM_HID_024 to TRM_HID_030)
  if (filters.driver_id && filters.driver_id.length === 1) {
    hidden.add("nama_sopir");
  }
  if (filters.origin_id && filters.origin_id.length === 1) {
    hidden.add("asal");
  }
  if (filters.destination_id && filters.destination_id.length === 1) {
    hidden.add("tujuan");
  }

  return ALL_TRAVEL_ALLOWANCE_COLUMNS.filter((col) => !hidden.has(col));
}

export async function travelAllowanceService(
  input: TravelAllowanceQueryInput,
): Promise<TravelAllowanceResponse> {
  // 1. Validate date window (62 days max span, end not before start, last 62 days bound)
  validateDateWindow(input.date_from, input.date_to);

  const page = input.page ?? 1;
  const limit = REPORT_PAGE_SIZE;

  // 2. Fetch page rows and totals in parallel
  const [rows, aggregates] = await Promise.all([
    reportingRepository.findTravelAllowanceRows(input),
    reportingRepository.countAndSumTravelAllowance(input),
  ]);

  // 3. Compute visible columns according to MRTM auto-hide rules
  const visibleColumns = computeTravelAllowanceVisibleColumns({
    driver_id: input.driver_id,
    origin_id: input.origin_id,
    destination_id: input.destination_id,
    vehicle_category_id: input.vehicle_category_id,
  });

  // 4. Map DB rows to response rows
  const data: TravelAllowanceRow[] = rows.map((row, idx) => {
    const rowNumber = (page - 1) * limit + idx + 1;
    return {
      no: rowNumber,
      tanggal: row.orderDate,
      nama_sopir: stripDeletedSuffix(row.driverName) || "-",
      nopol: row.plateNumber,
      jenis_kendaraan: stripDeletedSuffix(row.vehicleCategoryName) || "-",
      no_sj_bds: row.deliveryNoteNumber,
      nama_material: stripDeletedSuffix(row.materialName) || "-",
      asal: stripDeletedSuffix(row.originName) || "-",
      tujuan: stripDeletedSuffix(row.destinationName) || "-",
      uang_jalan: Number(row.travelAllowanceAmount).toFixed(2),
    };
  });

  // 5. Calculate real travel allowance total
  const totals: TravelAllowanceTotals = {
    uang_jalan: Number(aggregates.sumTravelAllowance).toFixed(2),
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
