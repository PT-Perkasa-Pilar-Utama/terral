import { withRbac } from "@/middleware/rbac";
import { uploadHandler } from "@/modules/storage/upload/upload.handler";

/**
 * Backend-proxied multipart upload
 * @tag storage
 * @response StorageUploadResponse
 * @auth bearer
 * @openapi
 */
export const POST = withRbac(["fieldman_2", "super_admin"], uploadHandler);
