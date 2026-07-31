import type { NextRequest } from "next/server";
import { driversTemplateService } from "./drivers-template.service";

export async function driversTemplateHandler(_req: NextRequest): Promise<Response> {
  const buffer = await driversTemplateService();
  return new Response(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Disposition": 'attachment; filename="Template Sopir.xlsx"',
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    },
  });
}
