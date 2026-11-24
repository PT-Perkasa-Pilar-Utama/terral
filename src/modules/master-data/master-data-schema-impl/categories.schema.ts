import { z } from "@/lib/zod";
import { categoryTypeSchema } from "@terral/shared";

export const categorySchema = z.object({
  id: z.string().uuid(),
  type: categoryTypeSchema,
  name: z.string(),
  is_active: z.boolean(),
});
export type Category = z.infer<typeof categorySchema>;

export const categoryCreateSchema = z.object({
  type: categoryTypeSchema,
  name: z
    .string()
    .trim()
    .min(1, "Nama kategori wajib diisi")
    .max(50, "Nama kategori maksimal 50 karakter")
    .transform((v) => v.replace(/\s+/g, " ").toUpperCase()),
});
export type CategoryCreate = z.infer<typeof categoryCreateSchema>;

export const categoryPatchSchema = categoryCreateSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Payload pembaruan tidak boleh kosong",
  });
export type CategoryPatch = z.infer<typeof categoryPatchSchema>;

export const categoriesListQuerySchema = z.object({
  type: z.string().optional(),
});
export type CategoriesListQuery = z.infer<typeof categoriesListQuerySchema>;
