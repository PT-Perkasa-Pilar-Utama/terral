import { withRbac } from "@/middleware/rbac";
import { presignedHandler } from "@/modules/storage/presigned/presigned.handler";

/**
 * Refresh a presigned download URL
 * @tag storage
 * @response StoragePresignedResponse
 * @auth bearer
 * @openapi
 */
export const GET = withRbac(["fieldman_1", "fieldman_2", "super_admin"], presignedHandler);
