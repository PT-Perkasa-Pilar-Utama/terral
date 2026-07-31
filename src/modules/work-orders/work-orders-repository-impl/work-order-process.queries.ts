import { db } from "@/db/client";
import { workOrders, workOrderVolumes } from "@/db/schema";
import { eq } from "drizzle-orm";
import { UnprocessableEntityError } from "@/lib/errors";
import type { Tx, QueryClient } from "./types";

export type WorkOrderProcessDetails = {
  id: string;
  status: "ongoing" | "ready_to_process" | "done";
  workOrderNumber: string;
  orderType: "trucking_material" | "trucking_only";
  vehicleType: "internal" | "external";
};

/**
 * Fetch process-specific details of a work order.
 */
export async function findWorkOrderProcessDetailsById(
  id: string,
  tx?: Tx,
): Promise<WorkOrderProcessDetails | null> {
  const client: QueryClient = tx ?? db;
  const [row] = await client
    .select({
      id: workOrders.id,
      status: workOrders.status,
      workOrderNumber: workOrders.workOrderNumber,
      orderType: workOrders.orderType,
      vehicleType: workOrders.vehicleType,
    })
    .from(workOrders)
    .where(eq(workOrders.id, id))
    .limit(1);

  if (!row || !row.id) return null;
  return {
    id: row.id,
    status: row.status,
    workOrderNumber: row.workOrderNumber,
    orderType: row.orderType,
    vehicleType: row.vehicleType,
  };
}

/**
 * Insert a work order volume record.
 */
export async function insertWorkOrderVolume(
  volumeInput: typeof workOrderVolumes.$inferInsert,
  tx?: Tx,
): Promise<void> {
  const client: QueryClient = tx ?? db;
  await client.insert(workOrderVolumes).values(volumeInput);
}

/**
 * Updates a work order's status to 'done' and assigns completion values.
 */
export async function updateWorkOrderStatusToDone(
  id: string,
  displayNumber: string,
  completedAt: Date,
  updatedBy: string,
  tx?: Tx,
): Promise<{ id: string; status: "done"; displayNumber: string; completedAt: Date }> {
  const client: QueryClient = tx ?? db;
  const [row] = await client
    .update(workOrders)
    .set({
      status: "done",
      displayNumber,
      completedAt,
      updatedAt: completedAt,
      updatedBy,
    })
    .where(eq(workOrders.id, id))
    .returning({
      id: workOrders.id,
      status: workOrders.status,
      displayNumber: workOrders.displayNumber,
      completedAt: workOrders.completedAt,
    });

  if (!row || !row.id || row.status !== "done" || !row.displayNumber || !row.completedAt) {
    throw new UnprocessableEntityError(
      "DATABASE_WRITE_FAILED",
      "Gagal memperbarui status SPK ke selesai",
    );
  }

  return {
    id: row.id,
    status: "done",
    displayNumber: row.displayNumber,
    completedAt: row.completedAt,
  };
}

/**
 * Update a work order volume record.
 */
export async function updateWorkOrderVolume(
  workOrderId: string,
  volumeInput: Partial<typeof workOrderVolumes.$inferInsert>,
  tx?: Tx,
): Promise<void> {
  const client: QueryClient = tx ?? db;
  await client
    .update(workOrderVolumes)
    .set(volumeInput)
    .where(eq(workOrderVolumes.workOrderId, workOrderId));
}
