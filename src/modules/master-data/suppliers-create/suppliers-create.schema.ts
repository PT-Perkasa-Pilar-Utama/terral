import { z } from "@/lib/zod";
import { supplierSchema, supplierCreateSchema } from "../master-data.schema";

export const suppliersCreateRequestSchema = supplierCreateSchema;
export type SuppliersCreateRequest = z.infer<typeof suppliersCreateRequestSchema>;

export const suppliersCreateResponseSchema = z.object({
  success: z.literal(true),
  data: supplierSchema,
});
export type SuppliersCreateResponse = z.infer<typeof suppliersCreateResponseSchema>;

export const MOCK_REQUEST: SuppliersCreateRequest = {
  name: "PT Tarabatuh Manunggal",
  inisial: "TTM",
  category: "Perusahaan",
};

export const MOCK_RESPONSE: SuppliersCreateResponse = {
  success: true,
  data: {
    id: "e3a4e10f-2c8b-4a01-9a0d-1d2f00003001",
    code: "SUPP0001",
    name: "PT Tarabatuh Manunggal",
    inisial: "TTM",
    category: "Perusahaan",
    is_active: true,
    created_at: "2026-01-05T08:00:00+07:00",
    updated_at: "2026-01-05T08:00:00+07:00",
  },
};
