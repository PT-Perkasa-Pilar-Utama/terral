import { z } from "@/lib/zod";
import { categorySchema, categoryPatchSchema } from "../master-data.schema";

export const categoriesUpdateRequestSchema = categoryPatchSchema;
export type CategoriesUpdateRequest = z.infer<typeof categoriesUpdateRequestSchema>;

export const categoriesUpdateResponseSchema = z.object({
  success: z.literal(true),
  data: categorySchema,
});
export type CategoriesUpdateResponse = z.infer<typeof categoriesUpdateResponseSchema>;
