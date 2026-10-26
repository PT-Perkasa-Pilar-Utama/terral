import { z } from "zod";
import { REPORT_TYPES } from "./export.constants";
import type { ReportType } from "./export.constants";
import { uuidArrayTransform } from "../reporting.schema";
import { QUANTITY_TYPES } from "../sale-haulage/sale-haulage.schema";

export { REPORT_TYPES };
export type { ReportType };

export const reportTypeSchema = z.enum(REPORT_TYPES);

export const reportingExportQuerySchema = z.object({
  date_from: z.string().min(1, "Tanggal awal wajib diisi"),
  date_to: z.string().min(1, "Tanggal akhir wajib diisi"),
  supplier_id: uuidArrayTransform,
  customer_id: uuidArrayTransform,
  driver_id: uuidArrayTransform,
  origin_id: uuidArrayTransform,
  destination_id: uuidArrayTransform,
  vehicle_category_id: uuidArrayTransform,
  material_id: uuidArrayTransform,
  quantity_type: z.enum(QUANTITY_TYPES).optional(),
});

export type ReportingExportQuery = z.infer<typeof reportingExportQuerySchema>;

export type ReportingExportServiceInput = ReportingExportQuery & {
  actorId: string;
  ipAddress: string | null;
  report: ReportType;
  now?: Date | undefined;
};
