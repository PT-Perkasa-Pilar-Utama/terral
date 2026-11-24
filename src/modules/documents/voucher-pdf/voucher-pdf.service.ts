import { PDFDocument, StandardFonts } from "pdf-lib";
import { NotFoundError } from "@/lib/errors";
import {
  findAnyVoucherForPrint,
  findLatestVoucherForPrint,
  findWorkOrderPrintDetails,
} from "../documents.repository";
import { sanitizeFilenameSegment } from "../pdf/pdf-format.helper";
import { drawVoucherPdfPage } from "./voucher-pdf-page.helper";

export type GeneratedVoucherPdfResult = {
  bytes: Uint8Array;
  filename: string;
};

/**
 * Generates A5 Landscape PDF bytes with inline PNG QR code for primary or additional vouchers.
 */
export async function voucherPdfService(
  voucherId: string,
  baseUrl: string,
): Promise<GeneratedVoucherPdfResult> {
  const voucherRow = await findAnyVoucherForPrint(voucherId);
  if (!voucherRow) {
    throw new NotFoundError("Voucher tidak ditemukan");
  }

  const latestVoucher = await findLatestVoucherForPrint(voucherRow.workOrderId, voucherRow.type);
  const activeVoucher = latestVoucher ?? voucherRow;

  const wo = await findWorkOrderPrintDetails(voucherRow.workOrderId);
  if (!wo) {
    throw new NotFoundError("Surat Perintah Kerja tidak ditemukan");
  }

  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(`Voucher - ${wo.workOrderNumber}`);

  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontMono = await pdfDoc.embedFont(StandardFonts.CourierBold);

  await drawVoucherPdfPage({
    pdfDoc,
    font,
    fontBold,
    fontMono,
    voucher: activeVoucher,
    driverName: wo.driverName,
    vehiclePlate: wo.vehiclePlate,
    destinationName: wo.destinationName,
    baseUrl,
  });

  const bytes = await pdfDoc.save();
  const safeSpk = sanitizeFilenameSegment(wo.workOrderNumber);
  const safeDate = sanitizeFilenameSegment(wo.orderDate);

  return {
    bytes,
    filename: `Voucher-${safeSpk}-${safeDate}.pdf`,
  };
}
