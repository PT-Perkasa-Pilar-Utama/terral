import { findWorkOrderAttachments, findWorkOrderDetailById } from "../work-orders.repository";
import { NotFoundError } from "@/lib/errors";
import { presignedGetUrl } from "@/lib/s3";
import type { AttachmentsListResponse } from "./attachments-list.schema";

export type AttachmentsListServiceInput = {
  workOrderId: string;
};

export async function attachmentsListService(
  input: AttachmentsListServiceInput,
): Promise<AttachmentsListResponse["data"]> {
  const { workOrderId } = input;

  const wo = await findWorkOrderDetailById(workOrderId);
  if (!wo) {
    throw new NotFoundError("SPK tidak ditemukan");
  }

  const rows = await findWorkOrderAttachments(workOrderId);

  return rows.map((row) => ({
    id: row.id,
    category: row.category,
    original_name: row.originalName,
    mime_type: row.mimeType,
    size_bytes: row.sizeBytes,
    download_url: presignedGetUrl(row.storedKey),
    uploaded_at: row.uploadedAt ? row.uploadedAt.toISOString() : new Date().toISOString(),
  }));
}
