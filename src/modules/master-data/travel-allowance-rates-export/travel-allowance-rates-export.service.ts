import { db } from "@/db/client";
import { travelAllowanceRates, locations, categories } from "@/db/schema";
import { eq, aliasedTable } from "drizzle-orm";
import { exportToExcel } from "../bulk/bulk.utils";
import { auditService } from "@/modules/audit/audit.service";
import { stripDeletedSuffix } from "@/lib/utils";

export type TravelAllowanceRatesExportServiceInput = {
  actorId: string;
  ipAddress: string | null;
};

const originLocations = aliasedTable(locations, "origin_locations");
const destinationLocations = aliasedTable(locations, "destination_locations");

export async function travelAllowanceRatesExportService(
  input: TravelAllowanceRatesExportServiceInput,
): Promise<Buffer> {
  const { actorId, ipAddress } = input;

  return await db.transaction(async (tx) => {
    const list = await tx
      .select({
        id: travelAllowanceRates.id,
        amount: travelAllowanceRates.amount,
        origin_name: originLocations.name,
        destination_name: destinationLocations.name,
        vehicle_category: categories.name,
      })
      .from(travelAllowanceRates)
      .innerJoin(originLocations, eq(travelAllowanceRates.originLocationId, originLocations.id))
      .innerJoin(
        destinationLocations,
        eq(travelAllowanceRates.destinationLocationId, destinationLocations.id),
      )
      .innerJoin(categories, eq(travelAllowanceRates.vehicleCategoryId, categories.id))
      .where(eq(travelAllowanceRates.isActive, true))
      .orderBy(originLocations.name, destinationLocations.name);

    const headers = ["Nama Asal", "Nama Tujuan", "Kategori Kendaraan", "Nominal Uang Jalan"];
    const rows = list.map((item) => ({
      "Nama Asal": item.origin_name ? stripDeletedSuffix(item.origin_name) : "",
      "Nama Tujuan": item.destination_name ? stripDeletedSuffix(item.destination_name) : "",
      "Kategori Kendaraan": stripDeletedSuffix(item.vehicle_category),
      "Nominal Uang Jalan": Math.round(parseFloat(item.amount)),
    }));

    const buffer = await exportToExcel("Uang Jalan", headers, rows);

    // Audit log the export itself
    await auditService.log(tx, {
      userId: actorId,
      module: "master_data",
      entityType: "travel_allowance_rate",
      entityId: crypto.randomUUID(),
      action: "audit_export",
      beforeState: null,
      afterState: { count: list.length },
      ipAddress,
    });

    return buffer;
  });
}
