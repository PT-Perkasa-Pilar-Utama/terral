import { db } from "@/db/client";
import { workOrderAttachments } from "@/db/schema";
import { eq, and } from "drizzle-orm";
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
    version: row.version ?? 1,
    uploadedAt: row.uploadedAt,
  }));
}
