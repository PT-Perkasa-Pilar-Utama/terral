import type { NextRequest } from "next/server";
import { accessCookieHeader, refreshCookieHeader } from "../auth.cookies";
import { loginRequestSchema } from "./login.schema";
import { loginService } from "./login.service";
import { jsonOk, jsonError, jsonFromUnknown } from "@/lib/http";

export async function loginHandler(req: NextRequest): Promise<Response> {
  try {
    const body = await req.json().catch(() => null);
    const parsed = loginRequestSchema.safeParse(body);

    if (!parsed.success) {
      const fieldErrors = parsed.error.flatten().fieldErrors;
      const details: Array<{ field: string; message: string }> = [];
      for (const [field, messages] of Object.entries(fieldErrors)) {
        if (messages && messages.length > 0) {
          details.push({ field, message: "Field ini wajib diisi" });
        }
      }
      return jsonError("VALIDATION_ERROR", "Data tidak valid", 400, details);
    }

    const result = await loginService(parsed.data);

    const response = jsonOk({
      access_token: result.access_token,
      expires_in: result.expires_in,
      user: result.user,
    });

    response.headers.append("Set-Cookie", accessCookieHeader(result.access_token));
    response.headers.append("Set-Cookie", refreshCookieHeader(result.refresh_token));

    return response;
  } catch (err) {
    return jsonFromUnknown(err);
  }
}
