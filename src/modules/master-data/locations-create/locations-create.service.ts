import { db } from "@/db/client";
import { findLocationByCode, findLocationByName, insertLocation } from "../master-data.repository";
import { ConflictError } from "@/lib/errors";
import { auditService } from "@/modules/audit/audit.service";
import { invalidateCacheNamespace } from "@/lib/cache";
import type { locationsCreateRequest } from "./locations-create.schema";
import type { Location } from "../master-data.schema";

export type LocationsCreateServiceInput = {
  payload: locationsCreateRequest;
  actorId: string;
  ipAddress: string | null;
};

export async function locationsCreateService(
  input: LocationsCreateServiceInput,
): Promise<Location> {
  const { payload, actorId, ipAddress } = input;

  const result = await db.transaction(async (tx) => {
    const upperCode = payload.code.toUpperCase();
    const upperName = payload.name.toUpperCase();

    // Enforce unique location code (case-insensitive)
    const existingCode = await findLocationByCode(upperCode, tx);
    if (existingCode) {
      throw new ConflictError("DUPLICATE_LOCATION_CODE", "Kode Lokasi sudah digunakan");
    }

    // Enforce unique location name (case-insensitive)
    const existingName = await findLocationByName(upperName, tx);
    if (existingName) {
      throw new ConflictError("DUPLICATE_LOCATION_NAME", "Nama Lokasi sudah digunakan");
    }

    const newLocation = await insertLocation(
      {
        code: upperCode,
        name: upperName,
        type: payload.type,
      },
      tx,
    );

    const locationId = newLocation.id ?? "";

    await auditService.log(tx, {
      userId: actorId,
      module: "master_data",
      entityType: "location",
      entityId: locationId,
      action: "create",
      beforeState: null,
      afterState: {
        id: locationId,
        code: newLocation.code,
        name: newLocation.name,
        type: newLocation.type,
        is_active: newLocation.isActive,
      },
      ipAddress,
    });

    return {
      id: locationId,
      code: newLocation.code,
      name: newLocation.name,
      type: newLocation.type as "origin" | "destination" | "bidirectional",
      is_active: newLocation.isActive,
      created_at: (newLocation.createdAt ?? new Date()).toISOString(),
      updated_at: (newLocation.updatedAt ?? new Date()).toISOString(),
    };
  });

  await invalidateCacheNamespace("mdcache:locations:*");

  return result;
}
