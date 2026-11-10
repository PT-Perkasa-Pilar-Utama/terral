import { and, eq, gte, inArray, lte, sql } from "drizzle-orm";
import { vehicles, workOrderVolumes, workOrders } from "../schema";
import { differenceM3, differenceTon } from "./builders";
import { SEED_PREFIX, MAX_DATE_DIFF_DAYS } from "./constants";
import { orderDateFor } from "./dates";
import type { SeedTx } from "./db-types";
import { loadIds, requireId, toMap } from "./refs";
import type { Refs } from "./refs";
import { ALL_VEHICLES } from "./vehicles";
import type { WorkOrderSpec } from "./types";

function pad(seq: number, width: number): string {
  return seq.toString().padStart(width, "0");
}

// Fixed ids keep ordering deterministic: the report sorts by order_date then id,
// so two SPK on the same day must come back in seq order.
// The API validates SPK numbers as YYMMDD-XXXX. Counters start at 9000 so seeded
// numbers never collide with the real daily counter (which counts up from 0001).
function seedWorkOrderNumber(orderDate: string, seq: number): string {
  const yymmdd = `${orderDate.slice(2, 4)}${orderDate.slice(5, 7)}${orderDate.slice(8, 10)}`;
  return `${yymmdd}-${(9000 + seq).toString()}`;
}

function workOrderId(seq: number): string {
  return `5eed0000-0000-4000-8000-${seq.toString(16).padStart(12, "0")}`;
}

async function ensureVehicles(tx: SeedTx, refs: Refs): Promise<void> {
  const toCreate = ALL_VEHICLES.filter((v) => v.createdByScript);
  await tx
    .insert(vehicles)
    .values(
      toCreate.map((v) => ({
        plateNumber: v.plate,
        vehicleType: v.type,
        vehicleCategoryId: requireId(refs.categories, v.category, "Vehicle category"),
        supplierId: v.supplierCode ? requireId(refs.suppliers, v.supplierCode, "Supplier") : null,
      })),
    )
    .onConflictDoNothing({ target: vehicles.plateNumber });

  const plates = ALL_VEHICLES.map((v) => v.plate);
  const rows = await tx
    .select({ id: vehicles.id, key: vehicles.plateNumber })
    .from(vehicles)
    .where(inArray(vehicles.plateNumber, plates));
  for (const [plate, id] of toMap(rows)) {
    refs.vehicles.set(plate, id);
  }
}

function buildWorkOrderRow(
  s: WorkOrderSpec,
  today: string,
  refs: Refs,
): typeof workOrders.$inferInsert {
  const orderDate = orderDateFor(today, s.daysAgo);
  const finishedAt = s.status === "done" ? new Date(`${orderDate}T08:00:00+07:00`) : null;
  const tag = pad(s.seq, 4);
  return {
    id: workOrderId(s.seq),
    workOrderNumber: seedWorkOrderNumber(orderDate, s.seq),
    displayNumber: `${SEED_PREFIX}SPK-${tag}`,
    orderDate,
    orderType: s.orderType,
    customerId: requireId(refs.customers, s.customerCode, "Customer"),
    materialId: s.materialCode ? requireId(refs.materials, s.materialCode, "Material") : null,
    originLocationId: requireId(refs.locations, s.originCode, "Location"),
    destinationLocationId: requireId(refs.locations, s.destinationCode, "Location"),
    vehicleType: s.vehicle.type,
    vehicleId: requireId(refs.vehicles, s.vehicle.plate, "Vehicle"),
    driverId: requireId(refs.drivers, s.driverCode, "Driver"),
    deliveryNoteNumber: `${SEED_PREFIX}SJ-${tag}`,
    deliveryOrderNumber: s.withDeliveryOrder ? `${SEED_PREFIX}DO-${tag}` : null,
    hasTravelAllowance: s.travelAllowance > 0,
    travelAllowanceAmount: s.travelAllowance.toFixed(2),
    status: s.status,
    createdBy: refs.adminId,
    updatedBy: refs.adminId,
    submittedAt: finishedAt,
    completedAt: finishedAt,
  };
}

function milli(value: number): string {
  return (value / 1000).toFixed(3);
}

function buildVolumeRows(
  specs: WorkOrderSpec[],
  today: string,
): (typeof workOrderVolumes.$inferInsert)[] {
  return specs.flatMap((s) => {
    const v = s.volume;
    if (!v) {
      return [];
    }
    return [
      {
        workOrderId: workOrderId(s.seq),
        completionDate: orderDateFor(today, s.daysAgo),
        volumeUnit: "ton",
        densityTons: "1.600",
        densityM3: "1.000",
        loadingVolumeTons: milli(v.loadingTon),
        unloadingVolumeTons: milli(v.unloadingTon),
        loadingVolumeM3: milli(v.loadingM3),
        unloadingVolumeM3: milli(v.unloadingM3),
        volumeDifferenceTons: milli(differenceTon(v)),
        volumeDifferenceM3: milli(differenceM3(v)),
      },
    ];
  });
}

export async function insertSeed(tx: SeedTx, specs: WorkOrderSpec[], today: string): Promise<void> {
  const refs = await loadIds(tx, specs);
  await ensureVehicles(tx, refs);
  await tx.insert(workOrders).values(specs.map((s) => buildWorkOrderRow(s, today, refs)));
  await tx.insert(workOrderVolumes).values(buildVolumeRows(specs, today));
}

// Real SPK inside the window would be mixed into every Total on the sheet.
export async function countForeignDoneRows(tx: SeedTx, today: string): Promise<number> {
  const rows = await tx
    .select({ total: sql<number>`count(*)::int` })
    .from(workOrders)
    .where(
      and(
        eq(workOrders.status, "done"),
        gte(workOrders.orderDate, orderDateFor(today, MAX_DATE_DIFF_DAYS)),
        lte(workOrders.orderDate, today),
        sql`${workOrders.deliveryNoteNumber} not like ${`${SEED_PREFIX}%`}`,
      ),
    );
  return rows[0]?.total ?? 0;
}
