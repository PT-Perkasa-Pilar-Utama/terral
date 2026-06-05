import type { NextRequest } from "next/server";
import type { AuthUser } from "@/middleware/auth";
import type { RouteContext } from "@/middleware/rbac";
import { ValidationError } from "@/lib/errors";
import { jsonOk, jsonFromUnknown } from "@/lib/http";
import { attachmentsUploadService } from "./attachments-upload.service";
import {
  attachmentsUploadParamsSchema,
  attachmentsUploadRequestSchema,
} from "./attachments-upload.schema";

export async function attachmentsUploadHandler(
  req: NextRequest,
  user: AuthUser,
  ctx: RouteContext,
): Promise<Response> {
  try {
    const paramsParsed = attachmentsUploadParamsSchema.safeParse(await ctx.params);
    if (!paramsParsed.success) {
      throw new ValidationError("Data tidak valid");
    }
    const { id: workOrderId } = paramsParsed.data;

    const formData = await req.formData().catch(() => null);
    if (!formData) {
      throw new ValidationError("Data tidak valid: multipart form-data required");
    }

    const categoryRaw = formData.get("category");
    const file = formData.get("file");

    const bodyParsed = attachmentsUploadRequestSchema.safeParse({
      category: categoryRaw,
    });
    if (!bodyParsed.success) {
      const field = bodyParsed.error.issues[0]?.path[0]?.toString() ?? "category";
      const message = bodyParsed.error.issues[0]?.message ?? "Kategori lampiran tidak valid";
      throw new ValidationError("Data tidak valid", [{ field, message }]);
    }
    const { category } = bodyParsed.data;

    if (!file || !(file instanceof File)) {
      throw new ValidationError("File lampiran harus diisi");
    }

    const result = await attachmentsUploadService({
      workOrderId,
      category,
      file,
      uploadedBy: user.id,
    });

    return jsonOk(result, 201);
  } catch (err) {
    return jsonFromUnknown(err);
  }
}
