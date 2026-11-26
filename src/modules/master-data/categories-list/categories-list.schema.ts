import { z } from "@/lib/zod";
import { categorySchema } from "../master-data.schema";

export const categoriesListQuerySchema = z.object({
  type: z.string().optional(),
  q: z.string().optional(),
});
export type CategoriesListQuery = z.infer<typeof categoriesListQuerySchema>;

export const categoriesListResponseSchema = z.object({
  success: z.literal(true),
  data: z.array(categorySchema),
});
export type CategoriesListResponse = z.infer<typeof categoriesListResponseSchema>;
export type categoriesListResponse = z.infer<typeof categoriesListResponseSchema>;
