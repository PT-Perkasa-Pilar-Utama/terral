import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { attachmentsListService } from "./attachments-list.service";

export function attachmentsListHandler(_req: NextRequest): Response {
  return NextResponse.json(attachmentsListService());
}
