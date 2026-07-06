import { db } from "@/db/client";
import {
  insertAttachment,
  findCurrentAttachmentByCategoryAndName,
  findCurrentAttachmentByCategory,
  invalidateAttachment,
  findWorkOrderDetailById,
} from "../work-orders.repository";
import { uploadService } from "@/modules/storage/upload/upload.service";
import { NotFoundError, ValidationError } from "@/lib/errors";
import type {
  AttachmentsUploadResponse,
  AttachmentsUploadRequest,
} from "./attachments-upload.schema";

export type AttachmentsUploadServiceInput = {
  workOrderId: string;
  category: AttachmentsUploadRequest["category"];
  file: File;
  uploadedBy: string;
};

export async function attachmentsUploadService(
  input: AttachmentsUploadServiceInput,
): Promise<AttachmentsUploadResponse["data"]> {
  const { workOrderId, category, file, uploadedBy } = input;

  if (!file || !(file instanceof File)) {
    throw new ValidationError("File lampiran harus diisi");
  }

  const wo = await findWorkOrderDetailById(workOrderId);
  if (!wo) {
    throw new NotFoundError("SPK tidak ditemukan");
  }

  const fileBuffer = await file.arrayBuffer();
  const storagePath = `work-orders/${wo.workOrderNumber}`;

  const uploaded = await uploadService({
    fileBuffer,
    path: storagePath,
    scope: "work_orders",
  });

  return await db.transaction(async (tx) => {
    const current =
      category === "others"
        ? await findCurrentAttachmentByCategoryAndName(workOrderId, category, file.name, tx)
        : await findCurrentAttachmentByCategory(workOrderId, category, tx);

    let version = 1;
    if (current) {
      await invalidateAttachment(current.id, tx);
      version = current.version + 1;
    }

    const inserted = await insertAttachment(
      {
        workOrderId,
        category,
        originalName: file.name,
        storedKey: uploaded.key,
        mimeType: uploaded.mime_type,
        sizeBytes: uploaded.size_bytes,
        version,
        isCurrent: true,
        uploadedBy,
      },
      tx,
    );

    return {
      id: inserted.id,
      category: inserted.category as AttachmentsUploadRequest["category"],
      original_name: inserted.originalName,
      version: inserted.version,
      uploaded_at: inserted.uploadedAt.toISOString(),
    };
  });
}
