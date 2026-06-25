import type { NextRequest } from "next/server";
import { materialsExportService } from "./materials-export.service";
import type { AuthUser } from "@/middleware/auth";
import { ipFromRequest } from "@/lib/http";

export async function materialsExportHandler(req: NextRequest, user: AuthUser): Promise<Response> {
  const buffer = await materialsExportService({
    actorId: user.id,
    ipAddress: ipFromRequest(req),
  });

  return new Response(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Disposition": 'attachment; filename="Barang dan Jasa.xlsx"',
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    },
  });
}
