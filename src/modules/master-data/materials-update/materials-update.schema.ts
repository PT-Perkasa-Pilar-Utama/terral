import { z } from "@/lib/zod";
import { materialSchema, materialPatchSchema } from "../master-data.schema";

export const materialsUpdateRequestSchema = materialPatchSchema;
export type materialsUpdateRequest = z.infer<typeof materialsUpdateRequestSchema>;

export const materialsUpdateResponseSchema = z.object({
  success: z.literal(true),
  data: materialSchema,
});
export type materialsUpdateResponse = z.infer<typeof materialsUpdateResponseSchema>;

export const MOCK_REQUEST: materialsUpdateRequest = {
  name: "Screening Item B (revised)",
};

export const MOCK_RESPONSE: materialsUpdateResponse = {
  success: true,
  data: {
    id: "ab1c4e10-2c8b-4a01-9a0d-1d2f00001001",
    code: "SCR-B",
    name: "Screening Item B (revised)",
    category: "Material Batu",
    default_unit: "ton",
    is_active: true,
    created_at: "2026-01-05T08:00:00+07:00",
    updated_at: "2026-01-05T08:30:00+07:00",
  },
};
