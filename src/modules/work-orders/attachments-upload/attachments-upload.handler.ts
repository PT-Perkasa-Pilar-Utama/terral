import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { attachmentsUploadService } from "./attachments-upload.service";

export function attachmentsUploadHandler(_req: NextRequest): Response {
  return NextResponse.json(attachmentsUploadService());
}
