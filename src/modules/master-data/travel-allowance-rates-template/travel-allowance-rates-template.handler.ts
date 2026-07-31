import type { NextRequest } from "next/server";
import { travelAllowanceRatesTemplateService } from "./travel-allowance-rates-template.service";

export async function travelAllowanceRatesTemplateHandler(_req: NextRequest): Promise<Response> {
  const buffer = await travelAllowanceRatesTemplateService();
  return new Response(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Disposition": 'attachment; filename="Template Uang Jalan.xlsx"',
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    },
  });
}
