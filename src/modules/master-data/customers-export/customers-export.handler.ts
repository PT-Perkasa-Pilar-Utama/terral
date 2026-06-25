import type { NextRequest } from "next/server";
import { customersExportService } from "./customers-export.service";
import type { AuthUser } from "@/middleware/auth";
import { ipFromRequest } from "@/lib/http";

export async function customersExportHandler(req: NextRequest, user: AuthUser): Promise<Response> {
  const buffer = await customersExportService({
    actorId: user.id,
    ipAddress: ipFromRequest(req),
  });

  return new Response(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Disposition": 'attachment; filename="Pelanggan.xlsx"',
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    },
  });
}
