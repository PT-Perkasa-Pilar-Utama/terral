import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { attachmentsDeleteService } from "./attachments-delete.service";

export function attachmentsDeleteHandler(_req: NextRequest): Response {
  return NextResponse.json(attachmentsDeleteService());
}
