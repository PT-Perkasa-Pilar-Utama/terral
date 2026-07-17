import { db } from "@/db/client";
import { findDriverByCode, findDriverByName, insertDriver } from "../master-data.repository";
import { ConflictError } from "@/lib/errors";
import { auditService } from "@/modules/audit/audit.service";
import { invalidateCacheNamespace } from "@/lib/cache";
import type { driversCreateRequest } from "./drivers-create.schema";
import type { Driver } from "../master-data.schema";

export type DriversCreateServiceInput = {
  payload: driversCreateRequest;
  actorId: string;
  ipAddress: string | null;
};

export async function driversCreateService(input: DriversCreateServiceInput): Promise<Driver> {
  const { payload, actorId, ipAddress } = input;

  const result = await db.transaction(async (tx) => {
    // 1. Enforce unique code
    const existingCode = await findDriverByCode(payload.code, tx);
    if (existingCode) {
      throw new ConflictError("DUPLICATE_DRIVER_CODE", "Kode sopir sudah digunakan");
    }

    // 2. Enforce unique name (case-insensitive)
    const upperName = payload.name.toUpperCase();
    const existingName = await findDriverByName(upperName, tx);
    if (existingName) {
      throw new ConflictError("DUPLICATE_DRIVER_NAME", "Nama sopir sudah digunakan");
    }

    // 3. Insert driver
    const newDriver = await insertDriver(
      {
        code: payload.code,
        name: upperName,
        idCardNumber: payload.id_card_number ?? null,
        driverLicenseNumber: payload.driver_license_number ?? null,
        phone: payload.phone ?? null,
      },
      tx,
    );

    const driverId = newDriver.id ?? "";

    await auditService.log(tx, {
      userId: actorId,
      module: "master_data",
      entityType: "driver",
      entityId: driverId,
      action: "create",
      beforeState: null,
      afterState: {
        id: driverId,
        code: newDriver.code,
        name: newDriver.name,
        id_card_number: newDriver.idCardNumber,
        driver_license_number: newDriver.driverLicenseNumber,
        phone: newDriver.phone,
        is_active: newDriver.isActive,
      },
      ipAddress,
    });

    return {
      id: driverId,
      code: newDriver.code,
      name: newDriver.name,
      id_card_number: newDriver.idCardNumber,
      driver_license_number: newDriver.driverLicenseNumber,
      phone: newDriver.phone,
      is_active: newDriver.isActive,
      created_at: (newDriver.createdAt ?? new Date()).toISOString(),
      updated_at: (newDriver.updatedAt ?? new Date()).toISOString(),
    };
  });

  await invalidateCacheNamespace("mdcache:drivers:*");

  return result;
}
