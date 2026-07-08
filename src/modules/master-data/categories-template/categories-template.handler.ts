import type { NextRequest } from "next/server";
import { categoriesTemplateService } from "./categories-template.service";

export async function categoriesTemplateHandler(_req: NextRequest): Promise<Response> {
  const buffer = await categoriesTemplateService();
  return new Response(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Disposition": 'attachment; filename="Template Kategori.xlsx"',
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    },
  });
}
