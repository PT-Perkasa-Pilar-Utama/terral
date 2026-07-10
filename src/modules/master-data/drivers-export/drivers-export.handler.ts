import type { NextRequest } from "next/server";
import type { AuthUser } from "@/middleware/auth";
import { ipFromRequest } from "@/lib/http";
import { driversExportService } from "./drivers-export.service";

export async function driversExportHandler(req: NextRequest, user: AuthUser): Promise<Response> {
  const ipAddress = ipFromRequest(req) || null;
  const buffer = await driversExportService({
    actorId: user.id,
    ipAddress,
  });

  return new Response(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Disposition": 'attachment; filename="Sopir.xlsx"',
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    },
  });
}
