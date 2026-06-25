import type { NextRequest } from "next/server";
import { customersTemplateService } from "./customers-template.service";

export async function customersTemplateHandler(_req: NextRequest): Promise<Response> {
  const buffer = await customersTemplateService();
  return new Response(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Disposition": 'attachment; filename="Template Pelanggan.xlsx"',
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    },
  });
}
