import { z } from "zod";
import { REPORT_TYPES } from "./export.constants";
import type { ReportType } from "./export.constants";

export { REPORT_TYPES };
export type { ReportType };

export const reportTypeSchema = z.enum(REPORT_TYPES);

const uuidArrayPreprocessor = z.preprocess((val) => {
  if (val === undefined || val === null || val === "") {
    return undefined;
  }
  if (Array.isArray(val)) {
    return val;
  }
  return [val];
}, z.array(z.string().uuid("ID harus berupa UUID yang valid")).optional());

export const reportingExportQuerySchema = z.object({
  date_from: z.string().min(1, "Tanggal awal wajib diisi"),
  date_to: z.string().min(1, "Tanggal akhir wajib diisi"),
  supplier_id: uuidArrayPreprocessor,
  customer_id: uuidArrayPreprocessor,
  driver_id: uuidArrayPreprocessor,
  origin_id: uuidArrayPreprocessor,
  destination_id: uuidArrayPreprocessor,
  vehicle_category_id: uuidArrayPreprocessor,
  material_id: uuidArrayPreprocessor,
  quantity_type: z.enum(["loading", "unloading", "all"]).optional(),
  sort: z.string().optional(),
  order: z.enum(["asc", "desc"]).optional(),
});

export type ReportingExportQuery = z.infer<typeof reportingExportQuerySchema>;

export type ReportingExportServiceInput = ReportingExportQuery & {
  actorId: string;
  ipAddress: string | null;
  report: ReportType;
  now?: Date | undefined;
};
