import { z } from "zod";

export const REPORT_TYPES = [
  "purchase-haulage",
  "purchase-material",
  "sale-material",
  "sale-haulage",
  "travel-allowance",
] as const;

export type ReportType = (typeof REPORT_TYPES)[number];

export const paginationMetaSchema = z.object({
  page: z.number().int().min(1),
  limit: z.number().int().min(1),
  total: z.number().int().min(0),
});

export type PaginationMeta = z.infer<typeof paginationMetaSchema>;

export const REPORT_PAGE_SIZE = 10;

// Filter lists arrive either as repeated query keys (`supplier_id=a&supplier_id=b`)
// or comma-separated (`supplier_id=a,b`); both are normalised to a UUID array.
export const uuidArrayTransform = z
  .union([z.string(), z.array(z.string())])
  .transform((val): string[] => {
    if (Array.isArray(val)) {
      return val.flatMap((v) =>
        v
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      );
    }
    return val
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  })
  .pipe(z.array(z.string().uuid("ID harus berupa UUID yang valid")))
  .optional();
