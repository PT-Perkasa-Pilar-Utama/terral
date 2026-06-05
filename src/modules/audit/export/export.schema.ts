import { z } from "@/lib/zod";
import { successEnvelope } from "@/lib/api-envelope";

export const auditExportRequestSchema = z.object({
  module: z.enum(["work_orders", "master_data", "auth", "storage", "documents"]).optional(),
  action: z
    .enum([
      "create",
      "update",
      "delete",
      "submit",
      "process",
      "reprint_voucher",
      "redeem_voucher",
      "add_additional_allowance",
      "audit_export",
      "import",
      "login",
      "logout",
      "force_logout",
      "refresh",
    ])
    .optional(),
  record_id: z.string().optional(),
  date_from: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal tidak valid (YYYY-MM-DD)")
    .optional(),
  date_to: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal tidak valid (YYYY-MM-DD)")
    .optional(),
  user_id: z.string().uuid().optional(),
  include_raw: z.boolean().optional().default(false),
});
export type AuditExportRequest = z.infer<typeof auditExportRequestSchema>;

export const auditExportResponseSchema = successEnvelope(
  z.object({
    export_id: z.string().uuid(),
    download_url: z.string().url(),
    expires_at: z.string(),
    row_count: z.number().int(),
  }),
);
export type AuditExportResponse = z.infer<typeof auditExportResponseSchema>;

export const MOCK_REQUEST: AuditExportRequest = {
  date_from: "2026-01-01",
  date_to: "2026-03-30",
  include_raw: false,
};

export const MOCK_RESPONSE: AuditExportResponse = {
  success: true,
  data: {
    export_id: "66667777-8888-9999-aaaa-bbbbccccdddd",
    download_url: "https://s3.example.test/dev/exports/audit/2026-01-10-abc.xlsx?sig=...",
    expires_at: "2026-01-10T10:05:00+07:00",
    row_count: 128,
  },
};
