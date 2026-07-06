import { db } from "@/db/client";
import { workOrderAttachments } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { ConflictError } from "@/lib/errors";
import type { Tx, QueryClient, WorkOrderAttachmentRepositoryRow } from "./types";

/**
 * Fetches current attachments for a work order.
 */
export async function findWorkOrderAttachments(
  workOrderId: string,
  tx?: Tx,
): Promise<WorkOrderAttachmentRepositoryRow[]> {
  const client: QueryClient = tx ?? db;
  const rows = await client
    .select({
      id: workOrderAttachments.id,
      category: workOrderAttachments.category,
      originalName: workOrderAttachments.originalName,
      storedKey: workOrderAttachments.storedKey,
      mimeType: workOrderAttachments.mimeType,
      sizeBytes: workOrderAttachments.sizeBytes,
      version: workOrderAttachments.version,
      uploadedAt: workOrderAttachments.uploadedAt,
    })
    .from(workOrderAttachments)
    .where(
      and(
        eq(workOrderAttachments.workOrderId, workOrderId),
        eq(workOrderAttachments.isCurrent, true),
      ),
    );

  return rows.map((row) => ({
    id: row.id ?? "",
    category: (row.category ?? "others") as
      | "surat_jalan_perusahaan"
      | "surat_jalan_asal"
      | "surat_penjualan_asal"
      | "surat_penerimaan_tujuan"
      | "others",
    originalName: row.originalName ?? "",
    storedKey: row.storedKey ?? "",
    mimeType: row.mimeType ?? "application/pdf",
    sizeBytes: row.sizeBytes ?? 0,
    version: row.version ?? 1,
    uploadedAt: row.uploadedAt,
  }));
}

/**
 * Find a current attachment for a work order by category and original name.
 */
export async function findCurrentAttachmentByCategoryAndName(
  workOrderId: string,
  category: string,
  originalName: string,
  tx?: Tx,
): Promise<{ id: string; version: number } | null> {
  const client: QueryClient = tx ?? db;
  const [row] = await client
    .select({ id: workOrderAttachments.id, version: workOrderAttachments.version })
    .from(workOrderAttachments)
    .where(
      and(
        eq(workOrderAttachments.workOrderId, workOrderId),
        eq(workOrderAttachments.category, category),
        eq(workOrderAttachments.originalName, originalName),
        eq(workOrderAttachments.isCurrent, true),
      ),
    )
    .limit(1);
  if (!row) return null;
  return {
    id: row.id ?? "",
    version: row.version ?? 1,
  };
}

/**
 * Find a current attachment for a work order by category.
 */
export async function findCurrentAttachmentByCategory(
  workOrderId: string,
  category: string,
  tx?: Tx,
): Promise<{ id: string; version: number } | null> {
  const client: QueryClient = tx ?? db;
  const [row] = await client
    .select({ id: workOrderAttachments.id, version: workOrderAttachments.version })
    .from(workOrderAttachments)
    .where(
      and(
        eq(workOrderAttachments.workOrderId, workOrderId),
        eq(workOrderAttachments.category, category),
        eq(workOrderAttachments.isCurrent, true),
      ),
    )
    .limit(1);
  if (!row) return null;
  return {
    id: row.id ?? "",
    version: row.version ?? 1,
  };
}

/**
 * Invalidate a current attachment by ID.
 */
export async function invalidateAttachment(attachmentId: string, tx?: Tx): Promise<void> {
  const client: QueryClient = tx ?? db;
  await client
    .update(workOrderAttachments)
    .set({ isCurrent: false })
    .where(eq(workOrderAttachments.id, attachmentId));
}

/**
 * Insert a new attachment row.
 */
export async function insertAttachment(
  attachmentInput: typeof workOrderAttachments.$inferInsert,
  tx?: Tx,
): Promise<{
  id: string;
  category: string;
  originalName: string;
  storedKey: string;
  version: number;
  uploadedAt: Date;
}> {
  const client: QueryClient = tx ?? db;
  const [row] = await client.insert(workOrderAttachments).values(attachmentInput).returning({
    id: workOrderAttachments.id,
    category: workOrderAttachments.category,
    originalName: workOrderAttachments.originalName,
    storedKey: workOrderAttachments.storedKey,
    version: workOrderAttachments.version,
    uploadedAt: workOrderAttachments.uploadedAt,
  });
  if (!row) {
    throw new ConflictError("ATTACHMENT_INSERT_FAILED", "Gagal menyimpan lampiran");
  }
  return {
    id: row.id ?? "",
    category: row.category ?? "",
    originalName: row.originalName ?? "",
    storedKey: row.storedKey ?? "",
    version: row.version ?? 1,
    uploadedAt: row.uploadedAt ?? new Date(),
  };
}

/**
 * Find an attachment by ID and workOrderId, checking if it is current.
 */
export async function findAttachmentByIdAndWorkOrderId(
  attachmentId: string,
  workOrderId: string,
  tx?: Tx,
): Promise<{ id: string; category: string; isCurrent: boolean } | null> {
  const client: QueryClient = tx ?? db;
  const [row] = await client
    .select({
      id: workOrderAttachments.id,
      category: workOrderAttachments.category,
      isCurrent: workOrderAttachments.isCurrent,
    })
    .from(workOrderAttachments)
    .where(
      and(
        eq(workOrderAttachments.id, attachmentId),
        eq(workOrderAttachments.workOrderId, workOrderId),
      ),
    )
    .limit(1);
  if (!row) return null;
  return {
    id: row.id ?? "",
    category: row.category ?? "",
    isCurrent: row.isCurrent ?? false,
  };
}
