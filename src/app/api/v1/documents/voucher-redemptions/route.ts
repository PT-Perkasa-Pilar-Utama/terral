import { withRbac } from "@/middleware/rbac";
import { listVoucherRedemptionsHandler } from "@/modules/documents/voucher-redemptions/list.handler";

/**
 * Global Riwayat Pencairan Kasir (AC-28.01, AC-28.03)
 * @tag documents
 * @query q - Pencarian nomor voucher / sopir (optional)
 * @query date_from - Tanggal mulai YYYY-MM-DD (optional)
 * @query date_to - Tanggal akhir YYYY-MM-DD (optional)
 * @query page - Halaman ke (default 1)
 * @query limit - Jumlah per halaman (default 20)
 * @response VoucherRedemptionsListResponse
 * @auth bearer
 * @openapi
 */
export const GET = withRbac(["cashier"], listVoucherRedemptionsHandler);
