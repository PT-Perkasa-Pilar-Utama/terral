import type { NextRequest } from "next/server";
import type { AuthUser } from "@/middleware/auth";
import { ipFromRequest } from "@/lib/http";
import { travelAllowanceRatesExportService } from "./travel-allowance-rates-export.service";

export async function travelAllowanceRatesExportHandler(
  req: NextRequest,
  user: AuthUser,
): Promise<Response> {
  const ipAddress = ipFromRequest(req) || null;
  const buffer = await travelAllowanceRatesExportService({
    actorId: user.id,
    ipAddress,
  });

  return new Response(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Disposition": 'attachment; filename="Uang Jalan.xlsx"',
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    },
  });
}
