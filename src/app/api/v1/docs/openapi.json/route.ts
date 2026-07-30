import { withAccessKeyAuth } from "@/middleware/rbac";
import type { NextRequest } from "next/server";
import { readFileSync } from "fs";
import { join } from "path";

function openapiJsonHandler(req: NextRequest): Response {
  try {
    const filePath = join(process.cwd(), "openapi.json");
    const file = readFileSync(filePath, "utf-8");
    return new Response(file, {
      headers: {
        "content-type": "application/json",
      },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: "OpenAPI spec not found" }), {
      status: 404,
      headers: { "content-type": "application/json" },
    });
  }
}

export const GET = withAccessKeyAuth(openapiJsonHandler);
