import { db } from "@/db/client";
import {
  findLocationById,
  findLocationByCode,
  findLocationByName,
  updateLocation,
} from "../master-data.repository";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { auditService } from "@/modules/audit/audit.service";
import { invalidateCacheNamespace } from "@/lib/cache";
import type { locationsUpdateRequest } from "./locations-update.schema";
import type { Location } from "../master-data.schema";

export type LocationsUpdateServiceInput = {
  id: string;
  payload: locationsUpdateRequest;
  actorId: string;
  ipAddress: string | null;
};

export async function locationsUpdateService(
  input: LocationsUpdateServiceInput,
): Promise<Location> {
  const { id, payload, actorId, ipAddress } = input;

  const result = await db.transaction(async (tx) => {
    // 1. Verify existence
    const current = await findLocationById(id, tx);
    if (!current) {
      throw new NotFoundError("Lokasi tidak ditemukan");
    }

    const patch: {
      code?: string;
      name?: string;
      type?: "origin" | "destination" | "bidirectional";
    } = {};
    if (payload.code !== undefined) patch.code = payload.code.toUpperCase();
    if (payload.name !== undefined) patch.name = payload.name.toUpperCase();
    if (payload.type !== undefined) patch.type = payload.type;

    // 2. Validate uniqueness if code changed
    if (patch.code && patch.code !== current.code) {
      const existing = await findLocationByCode(patch.code, tx);
      if (existing && existing.id !== id) {
        throw new ConflictError("DUPLICATE_LOCATION_CODE", "Kode Lokasi sudah digunakan");
      }
    }

    // 3. Validate uniqueness if name changed
    if (patch.name && patch.name !== current.name) {
      const existing = await findLocationByName(patch.name, tx);
      if (existing && existing.id !== id) {
        throw new ConflictError("DUPLICATE_LOCATION_NAME", "Nama Lokasi sudah digunakan");
      }
    }

    // 4. Update
    const updated = await updateLocation(id, patch, tx);

    await auditService.log(tx, {
      userId: actorId,
      module: "master_data",
      entityType: "location",
      entityId: id,
      action: "update",
      beforeState: {
        id: current.id,
        code: current.code,
        name: current.name,
        type: current.type,
        is_active: current.isActive,
      },
      afterState: {
        id: updated.id,
        code: updated.code,
        name: updated.name,
        type: updated.type,
        is_active: updated.isActive,
      },
      ipAddress,
    });

    return {
      id: updated.id ?? "",
      code: updated.code,
      name: updated.name,
      type: updated.type as "origin" | "destination" | "bidirectional",
      is_active: updated.isActive,
      created_at: (updated.createdAt ?? new Date()).toISOString(),
      updated_at: (updated.updatedAt ?? new Date()).toISOString(),
    };
  });

  await invalidateCacheNamespace("mdcache:locations:*");

  return result;
}
