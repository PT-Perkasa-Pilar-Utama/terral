// Canonical Zod import. We keep this thin re-export so every schema in the
// codebase imports `z` from one place — that previously hosted
// `extendZodWithOpenApi`, which is no longer needed now that we use
// `next-openapi-gen` (build-time, JSDoc-driven). Removing the export would
// force a sweep of every `from "@/lib/zod"` import; keeping it lets future
// utilities (`.brand()`, custom refinements, etc.) live here.
export { z } from "zod";
