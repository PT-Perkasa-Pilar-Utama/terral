import { withRbac } from "@/middleware/rbac";
import { attachmentsUploadHandler } from "@/modules/work-orders/attachments-upload/attachments-upload.handler";

/**
 * Upload lampiran (Section III). Multipart.
 * @tag work-orders
 * @response AttachmentsUploadResponse
 * @auth bearer
 * @openapi
 */
export const POST = withRbac(["fieldman_2", "super_admin"], attachmentsUploadHandler);

import { attachmentsListHandler } from "@/modules/work-orders/attachments-list/attachments-list.handler";

/**
 * List lampiran with presigned download URLs
 * @tag work-orders
 * @response AttachmentsListResponse
 * @auth bearer
 * @openapi
 */
export const GET = withRbac(["fieldman_1", "fieldman_2", "super_admin"], attachmentsListHandler);
