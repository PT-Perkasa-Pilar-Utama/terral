import { z } from "@/lib/zod";
import { categorySchema, categoryCreateSchema } from "../master-data.schema";

export const categoriesCreateRequestSchema = categoryCreateSchema;
export type CategoriesCreateRequest = z.infer<typeof categoriesCreateRequestSchema>;

export const categoriesCreateResponseSchema = z.object({
  success: z.literal(true),
  data: categorySchema,
});
export type CategoriesCreateResponse = z.infer<typeof categoriesCreateResponseSchema>;
