import { REPORT_PAGE_SIZE } from "../reporting.schema";
import { stripDeletedSuffix } from "@/lib/utils";
import { validateDateWindow } from "../reporting-date";
import { reportingRepository } from "../reporting.repository";
import { saleMaterialCascade } from "../reporting-cascade";
import { ALL_SALE_MATERIAL_COLUMNS } from "./sale-material.schema";
import type {
  SaleMaterialQueryInput,
  SaleMaterialResponse,
  SaleMaterialRow,
} from "./sale-material.schema";

export function computeSaleMaterialVisibleColumns(filters: {
  customer_id?: string[] | undefined;
  vehicle_category_id?: string[] | undefined;
  material_id?: string[] | undefined;
}): string[] {
  const hidden = new Set<string>();

  if (filters.customer_id && filters.customer_id.length === 1) {
    hidden.add("nama_pelanggan");
  }
  if (filters.material_id && filters.material_id.length === 1) {
    hidden.add("nama_material");
  }

  return ALL_SALE_MATERIAL_COLUMNS.filter((col) => !hidden.has(col));
}

export async function saleMaterialService(
  input: SaleMaterialQueryInput,
): Promise<SaleMaterialResponse> {
  // 1. Validate date window (62 days max span, end not before start, last 62 days bound)
  validateDateWindow(input.date_from, input.date_to);

  const page = input.page ?? 1;
  const limit = REPORT_PAGE_SIZE;

  // 2. Fetch page rows and totals in parallel
  const [rows, aggregates] = await Promise.all([
    reportingRepository.findSaleMaterialRows(input),
    reportingRepository.countAndSumSaleMaterial(input),
  ]);

  // 3. Compute visible columns according to MRTM auto-hide rules, from the filters the
  //    report actually applied (a material without a customer is ignored by the query)
  const applied = saleMaterialCascade(input);
  const visibleColumns = computeSaleMaterialVisibleColumns({
    customer_id: applied.customer_id,
    vehicle_category_id: applied.vehicle_category_id,
    material_id: applied.material_id,
  });

  // 4. Map DB rows to response rows
  const data: SaleMaterialRow[] = rows.map((row, idx) => {
    const rowNumber = (page - 1) * limit + idx + 1;
    return {
      no: rowNumber,
      tanggal: row.orderDate,
      nama_pelanggan: stripDeletedSuffix(row.customerName) || "-",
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
