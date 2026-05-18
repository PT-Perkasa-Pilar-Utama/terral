import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { locationsListService } from "./locations-list.service";
import { jsonFromUnknown } from "@/lib/http";

export async function locationsListHandler(req: NextRequest): Promise<Response> {
  try {
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q") ?? "";
    const isActive = searchParams.get("is_active") !== "false";
    const page = parseInt(searchParams.get("page") ?? "1", 10);
    const limit = parseInt(searchParams.get("limit") ?? "20", 10);
    const type = searchParams.get("type") ?? "";

    const result = await locationsListService({
      q,
      isActive,
      page,
      limit,
      type,
    });
    return NextResponse.json(result);
  } catch (err) {
    return jsonFromUnknown(err);
  }
}
