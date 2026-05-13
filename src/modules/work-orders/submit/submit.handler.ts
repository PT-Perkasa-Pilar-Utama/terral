import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { submitService } from "./submit.service";

export function submitHandler(_req: NextRequest): Response {
  return NextResponse.json(submitService());
}
