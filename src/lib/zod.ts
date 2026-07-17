// Canonical Zod import. We keep this thin re-export so every schema in the
// codebase imports `z` from one place — that previously hosted
// `extendZodWithOpenApi`, which is no longer needed now that we use
// `next-openapi-gen` (build-time, JSDoc-driven). Removing the export would
// force a sweep of every `from "@/lib/zod"` import; keeping it lets future
// utilities (`.brand()`, custom refinements, etc.) live here.
import { z } from "zod";

const customErrorMap: z.core.$ZodErrorMap = (issue) => {
  if (issue.code === "invalid_value" && Array.isArray(issue.values)) {
    return `Pilihan tidak valid: diharapkan salah satu dari (${issue.values.join(" & ")})`;
  }
  if (issue.code === "invalid_union" && issue.discriminator && Array.isArray(issue.options)) {
    return `Pilihan tidak valid: diharapkan salah satu dari (${issue.options.join(" & ")})`;
  }
  return undefined;
};

z.setErrorMap(customErrorMap);

export { z };
