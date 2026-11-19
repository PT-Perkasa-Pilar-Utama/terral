import type { NextRequest } from "next/server";
import type { AuthUser } from "@/middleware/auth";
import type { RouteContext } from "@/middleware/rbac";
import { jsonOk, jsonFromUnknown } from "@/lib/http";
import { summaryCountsService } from "./summary-counts.service";

/**
 * Handle GET /api/v1/work-orders/summary-counts requests.
 * Returns aggregate counts of SPK with 'ongoing' and 'ready_to_process' status.
 */
export async function summaryCountsHandler(
  _req: NextRequest,
  _user?: AuthUser,
  _ctx?: RouteContext,
): Promise<Response> {
  try {
    const data = await summaryCountsService();
    return jsonOk(data);
  } catch (err) {
    return jsonFromUnknown(err);
  }
}
