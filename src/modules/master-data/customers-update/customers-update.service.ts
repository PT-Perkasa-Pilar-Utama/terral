import { db } from "@/db/client";
import { findCustomerById, findCustomerByName, updateCustomer } from "../master-data.repository";
import { NotFoundError, ConflictError } from "@/lib/errors";
import { auditService } from "@/modules/audit/audit.service";
import type { customersUpdateRequest } from "./customers-update.schema";
import type { Customer } from "../master-data.schema";

export type CustomersUpdateServiceInput = {
  id: string;
  payload: customersUpdateRequest;
  actorId: string;
  ipAddress: string | null;
};

export async function customersUpdateService(
  input: CustomersUpdateServiceInput,
): Promise<Customer> {
  const { id, payload, actorId, ipAddress } = input;

  return await db.transaction(async (tx) => {
    // 1. Load customer
    const current = await findCustomerById(id, tx);
    if (!current) {
      throw new NotFoundError("Pelanggan tidak ditemukan");
    }

    // 2. Enforce unique name if changed
    if (payload.name !== undefined && payload.name !== current.name) {
      const existing = await findCustomerByName(payload.name, tx);
      if (existing && existing.id !== id) {
        throw new ConflictError("DUPLICATE_CUSTOMER_NAME", "Pelanggan sudah pernah ditambahkan");
      }
    }

    // 3. Compute granular diff
    const beforeState: Record<string, unknown> = { id };
    const afterState: Record<string, unknown> = { id };
    const updatePatch: Record<string, unknown> = {};

    let hasChanges = false;

    // Check name
    if (payload.name !== undefined && payload.name !== current.name) {
      beforeState.name = current.name;
      afterState.name = payload.name;
      updatePatch.name = payload.name;
      hasChanges = true;
    }

    // Check inisial
    if (payload.inisial !== undefined && payload.inisial !== current.inisial) {
      beforeState.inisial = current.inisial;
      afterState.inisial = payload.inisial;
      updatePatch.inisial = payload.inisial;
      hasChanges = true;
    }

    // Check category
    if (payload.category !== undefined && payload.category !== current.category) {
      beforeState.category = current.category;
      afterState.category = payload.category;
      updatePatch.category = payload.category;
      hasChanges = true;
    }

    // Check address
    const targetAddress = payload.address === undefined ? current.address : payload.address;
    if (payload.address !== undefined && targetAddress !== current.address) {
      beforeState.address = current.address;
      afterState.address = targetAddress;
      updatePatch.address = targetAddress;
      hasChanges = true;
    }

    // Check contact
    const targetContact = payload.contact === undefined ? current.contact : payload.contact;
    if (payload.contact !== undefined && targetContact !== current.contact) {
      beforeState.contact = current.contact;
      afterState.contact = targetContact;
      updatePatch.contact = targetContact;
      hasChanges = true;
    }

    // 4. Return current customer directly if no changes (no-op)
    if (!hasChanges) {
      return {
        id: current.id ?? "",
        code: current.code,
        name: current.name,
        inisial: current.inisial,
        category: current.category,
        address: current.address,
        contact: current.contact,
        is_active: current.isActive,
        created_at: (current.createdAt ?? new Date()).toISOString(),
        updated_at: (current.updatedAt ?? new Date()).toISOString(),
      };
    }

    // 5. Update row inside transaction
    const updated = await updateCustomer(id, updatePatch, tx);

    // 6. Write to audit logs
    await auditService.log(tx, {
      userId: actorId,
      module: "master_data",
      entityType: "customer",
      entityId: id,
      action: "update",
      beforeState,
      afterState,
      ipAddress,
    });

    return {
      id: updated.id ?? "",
      code: updated.code,
      name: updated.name,
      inisial: updated.inisial,
      category: updated.category,
      address: updated.address,
      contact: updated.contact,
      is_active: updated.isActive,
      created_at: (updated.createdAt ?? new Date()).toISOString(),
      updated_at: (updated.updatedAt ?? new Date()).toISOString(),
    };
  });
}
