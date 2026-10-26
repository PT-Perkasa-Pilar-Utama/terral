import { db } from "@/db/client";
import { ValidationError } from "@/lib/errors";
import { auditService } from "@/modules/audit/audit.service";
import { validateDateWindow } from "../reporting-date";
import { cascadeEntityFilters } from "../reporting-cascade";
import { reportingRepository } from "../reporting.repository";
import { computePurchaseHaulageVisibleColumns } from "../purchase-haulage/purchase-haulage.service";
import { computePurchaseMaterialVisibleColumns } from "../purchase-material/purchase-material.service";
import { computeSaleHaulageVisibleColumns } from "../sale-haulage/sale-haulage.service";
import { computeSaleMaterialVisibleColumns } from "../sale-material/sale-material.service";
import { computeTravelAllowanceVisibleColumns } from "../travel-allowance/travel-allowance.service";
import { getReportExportFilename } from "./export.constants";
import type { ReportType } from "./export.constants";
import type { ReportingExportQuery, ReportingExportServiceInput } from "./export.schema";
import { buildExportFilterLines } from "./export-filter-lines";
import { REPORT_LAYOUTS } from "./export-layouts";
import {
  mapPurchaseHaulageRows,
  mapPurchaseMaterialRows,
  mapSaleMaterialRows,
  mapSaleHaulageRows,
  mapTravelAllowanceRows,
} from "./export-mappers";
import { renderReportWorkbook } from "./export-workbook";
import type { ExportRow } from "./export-workbook.types";
import type { QueryClient } from "../reporting-repository-impl/types";

const QUANTITY_TYPE_NOT_APPLICABLE_MESSAGE =
  "Jenis kuantitas hanya berlaku untuk laporan penjualan jasa angkut";

async function fetchExportRows(
  input: ReportingExportServiceInput,
  tx: QueryClient,
): Promise<ExportRow[]> {
  switch (input.report) {
    case "purchase-haulage":
      return mapPurchaseHaulageRows(
        await reportingRepository.findAllPurchaseHaulageRows(input, tx),
      );
    case "purchase-material":
      return mapPurchaseMaterialRows(
        await reportingRepository.findAllPurchaseMaterialRows(input, tx),
      );
    case "sale-material":
      return mapSaleMaterialRows(await reportingRepository.findAllSaleMaterialRows(input, tx));
    case "sale-haulage":
      return mapSaleHaulageRows(await reportingRepository.findAllSaleHaulageRows(input, tx));
    case "travel-allowance":
      return mapTravelAllowanceRows(
        await reportingRepository.findAllTravelAllowanceRows(input, tx),
      );
  }
}

// Same auto-hide rules the list endpoints use, so both show the same columns.
function computeVisibleColumns(report: ReportType, filters: ReportingExportQuery): string[] {
  switch (report) {
    case "purchase-haulage":
      return computePurchaseHaulageVisibleColumns(filters);
    case "purchase-material":
      return computePurchaseMaterialVisibleColumns(filters);
    case "sale-material":
      return computeSaleMaterialVisibleColumns(filters);
    case "sale-haulage":
      return computeSaleHaulageVisibleColumns(filters);
    case "travel-allowance":
      return computeTravelAllowanceVisibleColumns(filters);
  }
}

export async function reportingExportService(
  input: ReportingExportServiceInput,
): Promise<{ buffer: Buffer; filename: string; row_count: number }> {
  validateDateWindow(input.date_from, input.date_to);
  if (input.quantity_type !== undefined && input.report !== "sale-haulage") {
    throw new ValidationError(QUANTITY_TYPE_NOT_APPLICABLE_MESSAGE);
  }

  // The header and hidden columns read the same applied selection as the rows.
  const filters = { ...input, ...cascadeEntityFilters(input.report, input) };

  return await db.transaction(async (tx: QueryClient) => {
    const filterLines = await buildExportFilterLines(input.report, filters, tx);
    const rows = await fetchExportRows(input, tx);

    const buffer = await renderReportWorkbook({
      layout: REPORT_LAYOUTS[input.report],
      visibleColumns: computeVisibleColumns(input.report, filters),
      filterLines,
      rows,
    });
    const filename = getReportExportFilename(input.report, input.now ?? new Date());

    // Audit log entry in the same transaction
    await auditService.log(tx, {
      userId: input.actorId,
      module: "reporting",
      entityType: "reporting",
      entityId: crypto.randomUUID(),
      action: "report_export",
      beforeState: null,
      afterState: {
        report: input.report,
        filters: {
          date_from: input.date_from,
          date_to: input.date_to,
          supplier_id: input.supplier_id,
          customer_id: input.customer_id,
          driver_id: input.driver_id,
          origin_id: input.origin_id,
          destination_id: input.destination_id,
          vehicle_category_id: input.vehicle_category_id,
          material_id: input.material_id,
          quantity_type: input.quantity_type,
        },
      },
      ipAddress: input.ipAddress,
    });

    return {
      buffer,
      filename,
      row_count: rows.length,
    };
  });
}
