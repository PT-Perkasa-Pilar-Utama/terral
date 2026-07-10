import type { NextRequest } from "next/server";
import type { AuthUser } from "@/middleware/auth";
import { ipFromRequest } from "@/lib/http";
import { vehiclesExportService } from "./vehicles-export.service";

export async function vehiclesExportHandler(req: NextRequest, user: AuthUser): Promise<Response> {
  const ipAddress = ipFromRequest(req) || null;
  const buffer = await vehiclesExportService({
    actorId: user.id,
    ipAddress,
  });

  return new Response(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Disposition": 'attachment; filename="Kendaraan.xlsx"',
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    },
  });
}
