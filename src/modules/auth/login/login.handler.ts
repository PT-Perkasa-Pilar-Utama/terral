import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { loginService } from "./login.service";

export function loginHandler(_req: NextRequest): Response {
  return NextResponse.json(loginService());
}
