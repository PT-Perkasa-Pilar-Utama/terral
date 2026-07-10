import type { NextRequest } from "next/server";
import { suppliersTemplateService } from "./suppliers-template.service";

export async function suppliersTemplateHandler(_req: NextRequest): Promise<Response> {
  const buffer = await suppliersTemplateService();
  return new Response(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Disposition": 'attachment; filename="Template Pemasok.xlsx"',
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    },
  });
}
