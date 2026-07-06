import type { NextRequest } from "next/server";
import { materialsTemplateService } from "./materials-template.service";

export async function materialsTemplateHandler(_req: NextRequest): Promise<Response> {
  const buffer = await materialsTemplateService();
  return new Response(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Disposition": 'attachment; filename="Template Barang dan Jasa.xlsx"',
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    },
  });
}
