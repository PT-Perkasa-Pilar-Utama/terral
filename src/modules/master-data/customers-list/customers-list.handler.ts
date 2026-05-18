import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { customersListService } from "./customers-list.service";
import { jsonFromUnknown } from "@/lib/http";

export async function customersListHandler(req: NextRequest): Promise<Response> {
  try {
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q") ?? "";
    const isActive = searchParams.get("is_active") !== "false";
    const page = parseInt(searchParams.get("page") ?? "1", 10);
    const limit = parseInt(searchParams.get("limit") ?? "20", 10);

    const result = await customersListService({
      q,
      isActive,
      page,
      limit,
    });
    return NextResponse.json(result);
  } catch (err) {
    return jsonFromUnknown(err);
  }
}
