import { z } from "@/lib/zod";
import { materialSchema, materialCreateSchema } from "../master-data.schema";

export const materialsCreateRequestSchema = materialCreateSchema;
export type materialsCreateRequest = z.infer<typeof materialsCreateRequestSchema>;

export const materialsCreateResponseSchema = z.object({
  success: z.literal(true),
  data: materialSchema,
});
export type materialsCreateResponse = z.infer<typeof materialsCreateResponseSchema>;

export const MOCK_REQUEST: materialsCreateRequest = {
  code: "SCR-B",
  name: "Screening Item B",
  category: "Material Batu",
  default_unit: "ton",
};

export const MOCK_RESPONSE: materialsCreateResponse = {
  success: true,
  data: {
    id: "ab1c4e10-2c8b-4a01-9a0d-1d2f00001001",
    code: "SCR-B",
    name: "Screening Item B",
    category: "Material Batu",
    default_unit: "ton",
    is_active: true,
    created_at: "2026-01-05T08:00:00+07:00",
    updated_at: "2026-01-05T08:00:00+07:00",
  },
};
