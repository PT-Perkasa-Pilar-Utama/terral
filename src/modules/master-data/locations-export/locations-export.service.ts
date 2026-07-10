import { db } from "@/db/client";
import { locations } from "@/db/schema";
import { eq } from "drizzle-orm";
import { exportToExcel } from "../bulk/bulk.utils";
import { auditService } from "@/modules/audit/audit.service";

export type LocationsExportServiceInput = {
  actorId: string;
  ipAddress: string | null;
};

function getLocationTypeLabel(type: string): string {
  switch (type) {
    case "origin":
      return "ASAL";
    case "destination":
      return "TUJUAN";
    case "bidirectional":
      return "DUA ARAH";
    default:
      return type;
  }
}

export async function locationsExportService(input: LocationsExportServiceInput): Promise<Buffer> {
  const { actorId, ipAddress } = input;

  return await db.transaction(async (tx) => {
    const list = await tx
      .select()
      .from(locations)
      .where(eq(locations.isActive, true))
      .orderBy(locations.code);

    const headers = ["Kode Lokasi", "Nama Lokasi", "Tipe Lokasi"];
    const rows = list.map((loc) => ({
      "Kode Lokasi": loc.code,
      "Nama Lokasi": loc.name,
      "Tipe Lokasi": getLocationTypeLabel(loc.type),
    }));

    const buffer = await exportToExcel("Lokasi", headers, rows);

    // Audit log the export itself
    await auditService.log(tx, {
      userId: actorId,
      module: "master_data",
      entityType: "location",
      entityId: crypto.randomUUID(),
      action: "audit_export",
      beforeState: null,
      afterState: { count: list.length },
      ipAddress,
    });

    return buffer;
  });
}
