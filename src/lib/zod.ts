// Canonical Zod import. We keep this thin re-export so every schema in the
// codebase imports `z` from one place — that previously hosted
// `extendZodWithOpenApi`, which is no longer needed now that we use
// `next-openapi-gen` (build-time, JSDoc-driven). Removing the export would
// force a sweep of every `from "@/lib/zod"` import; keeping it lets future
// utilities (`.brand()`, custom refinements, etc.) live here.
import { z } from "zod";

const customErrorMap = (...args: unknown[]) => {
  const issue = args[0] as { code?: string; options?: string[] };
  const ctx = args[1] as { defaultError?: string } | undefined;

  if (issue.code === "invalid_enum_value" && issue.options) {
    return {
      message: `Pilihan tidak valid: diharapkan salah satu dari (${issue.options.join(" & ")})`,
    };
  }
  if (issue.code === "invalid_union_discriminator" && issue.options) {
    return {
      message: `Pilihan tidak valid: diharapkan salah satu dari (${issue.options.join(" & ")})`,
    };
  }

  // Custom fallback to intercept Zod's internal "Invalid option: expected one of "
  if (ctx && ctx.defaultError && ctx.defaultError.includes("Invalid option: expected one of")) {
    const options = ctx.defaultError.replace("Invalid option: expected one of ", "");
    return {
      message: `Pilihan tidak valid: diharapkan salah satu dari (${options.replace(/\|/g, "&").replace(/'/g, "")})`,
    };
  }

  return { message: ctx?.defaultError ?? "Format tidak valid" };
};

z.setErrorMap(customErrorMap);

export { z };
