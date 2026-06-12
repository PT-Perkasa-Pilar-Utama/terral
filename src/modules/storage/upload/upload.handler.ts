import type { NextRequest } from "next/server";
import { ValidationError } from "@/lib/errors";
import { jsonOk, jsonFromUnknown } from "@/lib/http";
import { uploadService } from "./upload.service";

export async function uploadHandler(req: NextRequest): Promise<Response> {
  try {
    const formData = await req.formData().catch(() => null);
    if (!formData) {
      throw new ValidationError("Data tidak valid: multipart form-data required");
    }

    const file = formData.get("file");
    const path = formData.get("path");
    const scope = formData.get("scope");

    if (!file || !(file instanceof File)) {
      throw new ValidationError("Data tidak valid: file field is required and must be a file");
    }
    if (!path || typeof path !== "string") {
      throw new ValidationError("Data tidak valid: path field is required and must be a string");
    }
    if (!scope || typeof scope !== "string") {
      throw new ValidationError("Data tidak valid: scope field is required and must be a string");
    }

    const fileBuffer = await file.arrayBuffer();

    const data = await uploadService({
      fileBuffer,
      path,
      scope,
    });

    return jsonOk(data, 201);
  } catch (err) {
    return jsonFromUnknown(err);
  }
}
