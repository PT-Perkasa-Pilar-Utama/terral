import { z } from "@/lib/zod";

export const auditRecordOptionsQuerySchema = z.object({
  q: z.string().optional().default(""),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});
export type AuditRecordOptionsQuery = z.infer<typeof auditRecordOptionsQuerySchema>;

export const auditRecordOptionEntrySchema = z.object({
  record_id: z.string(),
  work_order_number: z.string(),
  display_number: z.string().nullable(),
  change_count: z.number().int(),
  last_changed_at: z.string(),
});
export type AuditRecordOptionEntry = z.infer<typeof auditRecordOptionEntrySchema>;

export const auditRecordOptionsResponseSchema = z.object({
  success: z.literal(true),
  data: z.array(auditRecordOptionEntrySchema),
  meta: z.object({
    limit: z.number().int(),
    total: z.number().int(),
  }),
});
export type AuditRecordOptionsResponse = z.infer<typeof auditRecordOptionsResponseSchema>;

export const MOCK_REQUEST: AuditRecordOptionsQuery = {
  q: "260110",
  limit: 20,
};

export const MOCK_RESPONSE: AuditRecordOptionsResponse = {
  success: true,
  data: [
    {
      record_id: "TM.INT.260110-0017",
      work_order_number: "260110-0017",
      display_number: "TM.INT.260110-0017",
      change_count: 4,
      last_changed_at: "2025-12-04T09:15:00+07:00",
    },
  ],
  meta: {
    limit: 20,
    total: 1,
  },
};
