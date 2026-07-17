import { z } from "@/lib/zod";

export const categoriesDeleteResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({
    id: z.string().uuid(),
    is_active: z.literal(false),
  }),
});
export type CategoriesDeleteResponse = z.infer<typeof categoriesDeleteResponseSchema>;
