import { db } from "@/db/client";
import { workOrders } from "@/db/schema";
import { eq } from "drizzle-orm";
import { UnprocessableEntityError } from "@/lib/errors";
import type { Tx, QueryClient } from "./types";

/**
 * Fetches only the status and ID of a work order.
 */
export async function findWorkOrderStatusById(
  id: string,
  tx?: Tx,
): Promise<{ id: string; status: "ongoing" | "ready_to_process" | "done" } | null> {
  const client: QueryClient = tx ?? db;
  const [row] = await client
    .select({
      id: workOrders.id,
      status: workOrders.status,
    })
    .from(workOrders)
    .where(eq(workOrders.id, id))
    .limit(1);

  if (!row || !row.id) return null;
  return { id: row.id, status: row.status };
}

/**
 * Updates a work order's status to 'ready_to_process' and records submission times.
 */
export async function updateWorkOrderStatusToSubmitted(
  id: string,
  updatedBy: string,
  tx?: Tx,
): Promise<{ id: string; status: "ready_to_process"; submittedAt: Date | null }> {
  const client: QueryClient = tx ?? db;
  const now = new Date();
  const [row] = await client
    .update(workOrders)
    .set({
      status: "ready_to_process",
      submittedAt: now,
      updatedAt: now,
      updatedBy,
    })
    .where(eq(workOrders.id, id))
    .returning({
      id: workOrders.id,
      status: workOrders.status,
      submittedAt: workOrders.submittedAt,
    });

  if (!row || !row.id || row.status !== "ready_to_process") {
    throw new UnprocessableEntityError(
      "DATABASE_WRITE_FAILED",
      "Gagal memperbarui status SPK ke database",
    );
  }

  return { id: row.id, status: "ready_to_process", submittedAt: row.submittedAt };
}
