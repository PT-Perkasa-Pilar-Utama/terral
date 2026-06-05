import { db } from "@/db/client";
import { workOrders, workOrderAttachments } from "@/db/schema";
import { eq } from "drizzle-orm";
import { presignedGetUrl } from "@/lib/s3";
import { ForbiddenError, ValidationError, NotFoundError } from "@/lib/errors";
import type { StoragePresignedResponse } from "./presigned.schema";

export type StoragePresignedInput = {
  key: string;
};

export async function presignedService(
  input: StoragePresignedInput,
): Promise<StoragePresignedResponse["data"]> {
  const { key } = input;

  if (!key) {
    throw new ValidationError("Data tidak valid: key is required");
  }

  // Enforce matching key scope to prevent arbitrary S3 bucket read
  if (
    !key.startsWith("work-orders/") &&
    !key.startsWith("documents/") &&
    !key.startsWith("audit/")
  ) {
    throw new ForbiddenError("Anda tidak memiliki akses untuk tindakan ini");
  }

  // Verify the S3 key contains the work order's workOrderNumber and exists in DB
  if (key.startsWith("work-orders/")) {
    const parts = key.split("/");
    const woNum = parts[1];
    if (!woNum) {
      throw new ForbiddenError("Anda tidak memiliki akses untuk tindakan ini");
    }

    // Check if the work order exists
    const [wo] = await db
      .select({ id: workOrders.id })
      .from(workOrders)
      .where(eq(workOrders.workOrderNumber, woNum))
      .limit(1);
    if (!wo) {
      throw new NotFoundError("Lampiran tidak ditemukan");
    }

    // Check if the attachment is registered in the database
    const [att] = await db
      .select({ id: workOrderAttachments.id })
      .from(workOrderAttachments)
      .where(eq(workOrderAttachments.storedKey, key))
      .limit(1);
    if (!att) {
      throw new NotFoundError("Lampiran tidak ditemukan");
    }
  }

  const url = presignedGetUrl(key);
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();

  return {
    download_url: url,
    expires_at: expiresAt,
  };
}
