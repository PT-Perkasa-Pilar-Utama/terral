import { z } from "@/lib/zod";

export const categoriesImportResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({
    imported: z.number(),
    skipped: z.number(),
    conflicts: z.array(z.unknown()),
  }),
});
export type CategoriesImportResponse = z.infer<typeof categoriesImportResponseSchema>;
