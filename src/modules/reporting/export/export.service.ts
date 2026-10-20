import ExcelJS from "exceljs";
import { db } from "@/db/client";
import { auditService } from "@/modules/audit/audit.service";
import { validateDateWindow, getTodayInJakarta } from "../reporting-date";
import {
  REPORT_TITLES,
  REPORT_COLUMN_HEADER_LABELS,
  REPORT_FILTER_DEFS,
  QUANTITY_TYPE_LABELS,
  getReportExportFilename,
} from "./export.constants";
import type { ReportingExportServiceInput } from "./export.schema";
import { computeExportVisibleColumns } from "./export-columns";
import { resolveFilterEntityNames } from "./export-entity.queries";
import {
  fetchPurchaseHaulageExportRows,
  fetchPurchaseMaterialExportRows,
  fetchSaleMaterialExportRows,
  fetchSaleHaulageExportRows,
  fetchTravelAllowanceExportRows,
} from "./export.queries";
import {
  mapPurchaseHaulageRows,
  mapPurchaseMaterialRows,
  mapSaleMaterialRows,
  mapSaleHaulageRows,
  mapTravelAllowanceRows,
} from "./export-mappers";
import type { MappedExportResult } from "./export-mappers";
import type { QueryClient } from "../reporting-repository-impl/types";

function isDefaultDateRange(dateFrom: string, dateTo: string): boolean {
  const today = getTodayInJakarta();
  const yearMonth = today.slice(0, 7);
  const defaultFrom = `${yearMonth}-01`;
  return dateFrom === defaultFrom && dateTo === today;
}

export async function reportingExportService(
  input: ReportingExportServiceInput,
): Promise<{ buffer: Buffer; filename: string; row_count: number }> {
  validateDateWindow(input.date_from, input.date_to);

  return await db.transaction(async (tx: QueryClient) => {
    const visibleColumns = computeExportVisibleColumns(input.report, input);

    // 1. Build filter header lines
    const filterDefs = REPORT_FILTER_DEFS[input.report];
    const filterLines: string[] = [];

    for (const def of filterDefs) {
      if (def.key === "date") {
        if (isDefaultDateRange(input.date_from, input.date_to)) {
          filterLines.push("Tanggal : Semua");
        } else {
          filterLines.push(`Tanggal : ${input.date_from} s/d ${input.date_to}`);
        }
        continue;
      }

      if (def.key === "quantity_type") {
        const qtyLabel =
          input.quantity_type && QUANTITY_TYPE_LABELS[input.quantity_type]
            ? QUANTITY_TYPE_LABELS[input.quantity_type]
            : "Semua";
        filterLines.push(`${def.label} : ${qtyLabel}`);
        continue;
      }

      const rawVal = (input as unknown as Record<string, string[] | undefined>)[def.key];
      if (!rawVal || rawVal.length === 0) {
        filterLines.push(`${def.label} : Semua`);
      } else if (def.entityType) {
        const names = await resolveFilterEntityNames(def.entityType, rawVal, tx);
        filterLines.push(`${def.label} : ${names.join(", ")}`);
      }
    }

    // 2. Fetch rows and map to table rows & totals
    let mapped: MappedExportResult;
    switch (input.report) {
      case "purchase-haulage":
        mapped = mapPurchaseHaulageRows(await fetchPurchaseHaulageExportRows(input, tx));
        break;
      case "purchase-material":
        mapped = mapPurchaseMaterialRows(await fetchPurchaseMaterialExportRows(input, tx));
        break;
      case "sale-material":
        mapped = mapSaleMaterialRows(await fetchSaleMaterialExportRows(input, tx));
        break;
      case "sale-haulage":
        mapped = mapSaleHaulageRows(await fetchSaleHaulageExportRows(input, tx));
        break;
      case "travel-allowance":
        mapped = mapTravelAllowanceRows(await fetchTravelAllowanceExportRows(input, tx));
        break;
    }

    const { tableRows, totalMap } = mapped;

    // 3. Render XLSX with ExcelJS
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Rekapitulasi");

    const title1 = ws.addRow(["PT. BANGUN DJAJA SENTOSA"]);
    title1.font = { bold: true };
    const title2 = ws.addRow([REPORT_TITLES[input.report]]);
    title2.font = { bold: true };

    for (const line of filterLines) {
      ws.addRow([line]);
    }

    const headerLabels = visibleColumns.map((col) => REPORT_COLUMN_HEADER_LABELS[col] ?? col);
    const headerRow = ws.addRow(headerLabels);
    headerRow.font = { bold: true };

    for (const row of tableRows) {
      const values = visibleColumns.map((col) => row[col] ?? "-");
      ws.addRow(values);
    }

    const totalValues = visibleColumns.map((col) => totalMap[col] ?? "");
    const totalRow = ws.addRow(totalValues);
    totalRow.font = { bold: true };

    const buffer = Buffer.from(await wb.xlsx.writeBuffer());
    const filename = getReportExportFilename(input.report, input.now ?? new Date());

    // 4. Audit log entry in the same transaction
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
      row_count: tableRows.length,
    };
  });
}
