import { z } from "@/lib/zod";
import { successEnvelope } from "@/lib/api-envelope";

export const auditExportRequestSchema = z.object({
  record_id: z.string().optional(),
  date_from: z.string().optional(),
  date_to: z.string().optional(),
});
export type AuditExportRequest = z.infer<typeof auditExportRequestSchema>;

export const auditExportResponseSchema = successEnvelope(
  z.object({ presigned_url: z.string(), expires_in_seconds: z.number().int() }),
);
export type AuditExportResponse = z.infer<typeof auditExportResponseSchema>;

export const MOCK_REQUEST: AuditExportRequest = {
  date_from: "2026-01-01",
  date_to: "2026-03-30",
};

export const MOCK_RESPONSE: AuditExportResponse = {
  success: true,
  data: {
    presigned_url: "https://s3.example.test/dev/audit-exports/2026-01-10.xlsx?sig=...",
    expires_in_seconds: 300,
  },
};
