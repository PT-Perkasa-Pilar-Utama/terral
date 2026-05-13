import { z } from "@/lib/zod";
import { locationSchema, locationPatchSchema } from "../master-data.schema";

export const locationsUpdateRequestSchema = locationPatchSchema;
export type locationsUpdateRequest = z.infer<typeof locationsUpdateRequestSchema>;

export const locationsUpdateResponseSchema = z.object({
  success: z.literal(true),
  data: locationSchema,
});
export type locationsUpdateResponse = z.infer<typeof locationsUpdateResponseSchema>;

export const MOCK_REQUEST: locationsUpdateRequest = {
  type: "destination",
};

export const MOCK_RESPONSE: locationsUpdateResponse = {
  success: true,
  data: {
    id: "d2a4e10f-2c8b-4a01-9a0d-1d2f00002001",
    code: "CIAN",
    name: "Cianjur",
    type: "destination",
    is_active: true,
    created_at: "2026-01-05T08:00:00+07:00",
    updated_at: "2026-01-05T08:30:00+07:00",
  },
};
