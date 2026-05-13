import { z } from "@/lib/zod";
import { auditEntrySchema } from "../audit.schema";

export const auditListResponseSchema = z.object({
  success: z.literal(true),
  data: z.array(auditEntrySchema),
  meta: z.object({ page: z.number().int(), limit: z.number().int(), total: z.number().int() }),
});
export type AuditListResponse = z.infer<typeof auditListResponseSchema>;

export const MOCK_RESPONSE: AuditListResponse = {
  success: true,
  data: [
    {
      id: "66667777-8888-9999-aaaa-bbbbccccdddd",
      user: {
        id: "8b3d1a24-2b62-4f7a-8d1c-8c8a31f1a001",
        username: "Admin1",
      },
      module: "work_orders",
      entity_type: "work_order",
      entity_id: "11112222-3333-4444-5555-666677770017",
      action: "update",
      before_state: {
        destination_location_id: "d2a4e10f-2c8b-4a01-9a0d-1d2f00002001",
      },
      after_state: {
        destination_location_id: "d2a4e10f-2c8b-4a01-9a0d-1d2f00002099",
      },
      ip_address: "10.10.2.42",
      created_at: "2026-01-10T09:30:00+07:00",
    },
  ],
  meta: {
    page: 1,
    limit: 20,
    total: 1,
  },
};
