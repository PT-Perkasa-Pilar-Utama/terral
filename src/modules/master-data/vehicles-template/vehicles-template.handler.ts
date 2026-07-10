import type { NextRequest } from "next/server";
import { vehiclesTemplateService } from "./vehicles-template.service";

export async function vehiclesTemplateHandler(_req: NextRequest): Promise<Response> {
  const buffer = await vehiclesTemplateService();
  return new Response(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Disposition": 'attachment; filename="Template Kendaraan.xlsx"',
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    },
  });
}
