import type { NextRequest } from "next/server";
import type { AuthUser } from "@/middleware/auth";
import { jsonOk, jsonFromUnknown, ipFromRequest } from "@/lib/http";
import { ValidationError } from "@/lib/errors";
import { createWorkOrderRequestSchema } from "./create.schema";
import { createWorkOrderService } from "./create.service";

/**
 * Handler for POST /api/v1/work-orders.
 * Parses and validates input, resolves actor & IP, and executes service.
 */
export async function createHandler(req: NextRequest, user: AuthUser): Promise<Response> {
  try {
    const json = await req.json();
    const parsed = createWorkOrderRequestSchema.safeParse(json);

    if (!parsed.success) {
      const details = parsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));
      throw new ValidationError("Data tidak valid", details);
    }

    const ipAddress = ipFromRequest(req) || null;

    const result = await createWorkOrderService({
      payload: parsed.data,
      actorId: user.id,
      ipAddress,
    });

    return jsonOk(
      {
        id: result.id,
        work_order_number: result.workOrderNumber,
        display_number: result.displayNumber,
        status: result.status,
        order_date: result.orderDate,
        order_type: result.orderType,
        travel_allowance_amount: result.travelAllowanceAmount,
        primary_voucher_id: result.primaryVoucherId,
        created_at: result.createdAt.toISOString(),
      },
      201,
    );
  } catch (err) {
    return jsonFromUnknown(err);
  }
}
