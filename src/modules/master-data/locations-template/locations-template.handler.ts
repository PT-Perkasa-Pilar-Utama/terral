import type { NextRequest } from "next/server";
import { locationsTemplateService } from "./locations-template.service";

export async function locationsTemplateHandler(_req: NextRequest): Promise<Response> {
  const buffer = await locationsTemplateService();
  return new Response(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Disposition": 'attachment; filename="Template Lokasi.xlsx"',
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    },
  });
}
