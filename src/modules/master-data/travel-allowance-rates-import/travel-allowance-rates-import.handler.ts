import type { NextRequest } from "next/server";
import { travelAllowanceRatesImportService } from "./travel-allowance-rates-import.service";
import { validateImportFile } from "../bulk/bulk.utils";
import { jsonOk, jsonError, ipFromRequest } from "@/lib/http";
import type { AuthUser } from "@/middleware/auth";

export async function travelAllowanceRatesImportHandler(
  req: NextRequest,
  user: AuthUser,
): Promise<Response> {
  const formData = await req.formData().catch(() => null);
  if (!formData) {
    return jsonError("VALIDATION_ERROR", "Request body must be multipart/form-data", 400);
  }

  const file = formData.get("file");
  if (!file || !(file instanceof File)) {
    return jsonError("VALIDATION_ERROR", "File import wajib diunggah", 400);
  }

  try {
    validateImportFile(file);

    const buffer = Buffer.from(await file.arrayBuffer());
    const result = await travelAllowanceRatesImportService({
      fileBuffer: buffer,
      actorId: user.id,
      ipAddress: ipFromRequest(req),
    });

    return jsonOk(result, 201);
  } catch (err: unknown) {
    if (err && typeof err === "object" && "_isDomainError" in err) {
      const domErr = err as unknown as {
        code: string;
        message: string;
        status: number;
        details?: unknown;
      };
      return jsonError(
        domErr.code,
        domErr.message,
        domErr.status,
        domErr.details as ReadonlyArray<{ field: string; message: string }>,
      );
    }
    return jsonError("INTERNAL_ERROR", "Terjadi kesalahan pada server", 500);
  }
}
