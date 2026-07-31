import { db } from "@/db/client";
import { findAttachmentByIdAndWorkOrderId, invalidateAttachment } from "../work-orders.repository";
import { NotFoundError, ForbiddenError } from "@/lib/errors";

export type AttachmentsDeleteServiceInput = {
  workOrderId: string;
  attachmentId: string;
};

export async function attachmentsDeleteService(
  input: AttachmentsDeleteServiceInput,
): Promise<void> {
  const { workOrderId, attachmentId } = input;

  return await db.transaction(async (tx) => {
    const att = await findAttachmentByIdAndWorkOrderId(attachmentId, workOrderId, tx);

    if (!att || !att.isCurrent) {
      throw new NotFoundError("Lampiran tidak ditemukan atau milik SPK lain");
    }

    if (att.category !== "others") {
      throw new ForbiddenError("Kategori ini wajib dan tidak dapat dihapus");
    }

    await invalidateAttachment(attachmentId, tx);
  });
}
