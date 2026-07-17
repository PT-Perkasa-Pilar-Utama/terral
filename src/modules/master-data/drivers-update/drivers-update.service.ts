import { db } from "@/db/client";
import {
  findDriverById,
  findDriverByCode,
  findDriverByName,
  updateDriver,
} from "../master-data.repository";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { auditService } from "@/modules/audit/audit.service";
import { invalidateCacheNamespace } from "@/lib/cache";
import type { driversUpdateRequest } from "./drivers-update.schema";
import type { Driver } from "../master-data.schema";

export type DriversUpdateServiceInput = {
  id: string;
  payload: driversUpdateRequest;
  actorId: string;
  ipAddress: string | null;
};

export async function driversUpdateService(input: DriversUpdateServiceInput): Promise<Driver> {
  const { id, payload, actorId, ipAddress } = input;

  const result = await db.transaction(async (tx) => {
    // 1. Verify existence
    const current = await findDriverById(id, tx);
    if (!current) {
      throw new NotFoundError("Sopir tidak ditemukan");
    }

    const patch: {
      code?: string;
      name?: string;
      idCardNumber?: string | null;
      driverLicenseNumber?: string | null;
      phone?: string | null;
    } = {};

    if (payload.code !== undefined) {
      const existing = await findDriverByCode(payload.code, tx);
      if (existing && existing.id !== id) {
        throw new ConflictError("DUPLICATE_DRIVER_CODE", "Kode sopir sudah digunakan");
      }
      patch.code = payload.code;
    }

    if (payload.name !== undefined) {
      const upperName = payload.name.toUpperCase();
      const existing = await findDriverByName(upperName, tx);
      if (existing && existing.id !== id) {
        throw new ConflictError("DUPLICATE_DRIVER_NAME", "Nama sopir sudah digunakan");
      }
      patch.name = upperName;
    }

    if (payload.id_card_number !== undefined) patch.idCardNumber = payload.id_card_number;
    if (payload.driver_license_number !== undefined)
      patch.driverLicenseNumber = payload.driver_license_number;
    if (payload.phone !== undefined) patch.phone = payload.phone;

    // 2. Perform update
    const updated = await updateDriver(id, patch, tx);

    await auditService.log(tx, {
      userId: actorId,
      module: "master_data",
      entityType: "driver",
      entityId: id,
      action: "update",
      beforeState: {
        id: current.id,
        code: current.code,
        name: current.name,
        id_card_number: current.idCardNumber,
        driver_license_number: current.driverLicenseNumber,
        phone: current.phone,
        is_active: current.isActive,
      },
      afterState: {
        id: updated.id,
        code: updated.code,
        name: updated.name,
        id_card_number: updated.idCardNumber,
        driver_license_number: updated.driverLicenseNumber,
        phone: updated.phone,
        is_active: updated.isActive,
      },
      ipAddress,
    });

    return {
      id: updated.id ?? "",
      code: updated.code,
      name: updated.name,
      id_card_number: updated.idCardNumber,
      driver_license_number: updated.driverLicenseNumber,
      phone: updated.phone,
      is_active: updated.isActive,
      created_at: (updated.createdAt ?? new Date()).toISOString(),
      updated_at: (updated.updatedAt ?? new Date()).toISOString(),
    };
  });

  await invalidateCacheNamespace("mdcache:drivers:*");

  return result;
}
