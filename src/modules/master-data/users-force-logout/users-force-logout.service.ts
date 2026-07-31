import { db } from "@/db/client";
import { findUserById } from "../master-data.repository";
import { NotFoundError } from "@/lib/errors";
import { invalidateUserSessions } from "@/lib/user-session";
import { auditService } from "@/modules/audit/audit.service";
import type { UsersForceLogoutResponse } from "./users-force-logout.schema";

export type UsersForceLogoutServiceInput = {
  id: string;
  actorId: string;
  ipAddress: string | null;
};

export async function usersForceLogoutService(
  input: UsersForceLogoutServiceInput,
): Promise<UsersForceLogoutResponse["data"]> {
  const { id, actorId, ipAddress } = input;

  return await db.transaction(async (tx) => {
    // 1. Find user
    const user = await findUserById(id, tx);
    if (!user) {
      throw new NotFoundError("User tidak ditemukan");
    }

    // 2. Fetch and invalidate active sessions in Redis
    const count = await invalidateUserSessions(id);

    // 3. Audit log
    await auditService.log(tx, {
      userId: actorId,
      module: "master_data",
      entityType: "user",
      entityId: id,
      action: "force_logout",
      beforeState: { user_id: id, invalidated_tokens: count },
      afterState: null,
      ipAddress,
    });

    return {
      user_id: id,
      invalidated_tokens: count,
    };
  });
}
