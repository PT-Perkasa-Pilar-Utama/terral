import { z } from "@/lib/zod";
import { supplierSchema, supplierPatchSchema } from "../master-data.schema";

export const suppliersUpdateRequestSchema = supplierPatchSchema;
export type SuppliersUpdateRequest = z.infer<typeof suppliersUpdateRequestSchema>;

export const suppliersUpdateResponseSchema = z.object({
  success: z.literal(true),
  data: supplierSchema,
});
export type SuppliersUpdateResponse = z.infer<typeof suppliersUpdateResponseSchema>;

export const MOCK_REQUEST: SuppliersUpdateRequest = {
  name: "PT Tarabatuh Manunggal Baru",
};

export const MOCK_RESPONSE: SuppliersUpdateResponse = {
  success: true,
  data: {
    id: "e3a4e10f-2c8b-4a01-9a0d-1d2f00003001",
    code: "SUPP0001",
    name: "PT Tarabatuh Manunggal Baru",
    inisial: "TTM",
    category: "Perusahaan",
    is_active: true,
    created_at: "2026-01-05T08:00:00+07:00",
    updated_at: "2026-01-05T08:30:00+07:00",
  },
};
