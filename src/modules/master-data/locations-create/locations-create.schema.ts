import { z } from "@/lib/zod";
import { locationSchema, locationCreateSchema } from "../master-data.schema";

export const locationsCreateRequestSchema = locationCreateSchema;
export type locationsCreateRequest = z.infer<typeof locationsCreateRequestSchema>;

export const locationsCreateResponseSchema = z.object({
  success: z.literal(true),
  data: locationSchema,
});
export type locationsCreateResponse = z.infer<typeof locationsCreateResponseSchema>;

export const MOCK_REQUEST: locationsCreateRequest = {
  code: "CIAN",
  name: "Cianjur",
  type: "bidirectional",
};

export const MOCK_RESPONSE: locationsCreateResponse = {
  success: true,
  data: {
    id: "d2a4e10f-2c8b-4a01-9a0d-1d2f00002001",
    code: "CIAN",
    name: "Cianjur",
    type: "bidirectional",
    is_active: true,
    created_at: "2026-01-05T08:00:00+07:00",
    updated_at: "2026-01-05T08:00:00+07:00",
  },
};
