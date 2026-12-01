import {
  findVoucherForPrint,
  findLatestVoucherForPrint,
  findWorkOrderPrintDetails,
} from "../documents.repository";
import { NotFoundError } from "@/lib/errors";
import { formatManualVoucherCode } from "@/lib/voucher-number";
import QRCode from "qrcode";
import { renderVoucherHtml } from "./voucher-html-template";

/**
 * Generates print-ready A5 Landscape HTML for a primary voucher with inline SVG QR.
 * Read-only: supports active vouchers as well as archival printing for redeemed/invalidated vouchers.
 * Meets AC-26.01, AC-04.03, and BE-CR-19.
 */
export async function voucherPrintService(voucherId: string, baseUrl: string): Promise<string> {
  // 1. Fetch the requested voucher row using the repository layer
  const voucherRow = await findVoucherForPrint(voucherId);
  if (!voucherRow) {
    throw new NotFoundError("Voucher tidak ditemukan");
  }

  // 2. Fetch the latest issued voucher row (reprint history resolution)
  const latestVoucher = await findLatestVoucherForPrint(voucherRow.workOrderId, voucherRow.type);
  const activeVoucher = latestVoucher ?? voucherRow;

  // 3. Fetch joined work order relations
  const wo = await findWorkOrderPrintDetails(voucherRow.workOrderId);
  if (!wo) {
    throw new NotFoundError("Surat Perintah Kerja tidak ditemukan");
  }

  // 4. Generate inline QR SVG preserving historical QR payload
  const redirectUrl = `${baseUrl}/api/v1/documents/vouchers/${activeVoucher.id}/redeem?t=${activeVoucher.qrToken}`;
  const qrSvg = await QRCode.toString(redirectUrl, {
    type: "svg",
    margin: 1,
    width: 130,
  });

  // 5. Render shared A5 print template (with archive marker when status !== "active")
  return renderVoucherHtml({
    title: `Cetak Voucher Uang Jalan - ${wo.driverName}`,
    driverName: wo.driverName,
    vehiclePlate: wo.vehiclePlate,
    destinationName: wo.destinationName,
    amount: activeVoucher.amount,
    issuedAt: activeVoucher.issuedAt,
    qrSvg,
    voucherCode: formatManualVoucherCode(activeVoucher.id),
    status: activeVoucher.status,
    voucherType: "primary",
  });
}
