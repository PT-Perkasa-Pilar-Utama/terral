import { PDFDocument, StandardFonts } from "pdf-lib";
import { NotFoundError } from "@/lib/errors";
import { redis } from "@/lib/redis";
import { findLatestVoucherForPrint, getWorkOrderPrintDetail } from "../documents.repository";
import { sanitizeFilenameSegment } from "../pdf/pdf-format.helper";
import { drawVoucherPdfPage } from "../voucher-pdf/voucher-pdf-page.helper";
import { drawSpkCopyPage } from "./work-order-pdf-page.helper";

export type GeneratedPdfResult = {
  bytes: Uint8Array;
  filename: string;
};

/**
 * Generates A5 Portrait PDF bytes for an SPK (Copies 1 & 2) plus optional A5 Landscape primary voucher page.
 * Strictly uses raw detail.workOrderNumber (BE-CR-11).
 */
export async function workOrderPdfService(
  workOrderId: string,
  baseUrl: string,
  printedBy?: { name: string; username: string },
): Promise<GeneratedPdfResult> {
  const detail = await getWorkOrderPrintDetail(workOrderId);
  if (!detail) {
    throw new NotFoundError("Surat Perintah Kerja tidak ditemukan");
  }

  const travelAllowance = detail.hasTravelAllowance
    ? Math.round(parseFloat(detail.travelAllowanceAmount))
    : 0;
  const additionalTravelAllowance =
    detail.additionalVoucher?.amount !== null && detail.additionalVoucher?.amount !== undefined
      ? Math.round(parseFloat(detail.additionalVoucher.amount))
      : 0;
  const totalTravelAllowance = travelAllowance + additionalTravelAllowance;

  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(`SPK - ${detail.workOrderNumber}`);

  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontItalic = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);
  const fontMono = await pdfDoc.embedFont(StandardFonts.CourierBold);

  const printedByInfo = printedBy ? `${printedBy.name} (${printedBy.username})` : "-";

  drawSpkCopyPage({
    pdfDoc,
    font,
    fontBold,
    fontItalic,
    detail,
    totalTravelAllowance,
    copyTitle: "SALINAN 1 - ARSIP OPERASIONAL KANTOR",
    printedByInfo,
  });

  drawSpkCopyPage({
    pdfDoc,
    font,
    fontBold,
    fontItalic,
    detail,
    totalTravelAllowance,
    copyTitle: "SALINAN 2 - ARSIP DRIVER / SOPIR",
    printedByInfo,
  });

  if (detail.hasTravelAllowance) {
    let isSet = 0;
    try {
      isSet = await redis.setnx(`work-order:printed:${workOrderId}`, "1");
    } catch {
      isSet = 1;
    }

    if (isSet === 1) {
      const latestVoucher = await findLatestVoucherForPrint(workOrderId, "primary");
      if (latestVoucher) {
        await drawVoucherPdfPage({
          pdfDoc,
          font,
          fontBold,
          fontMono,
          voucher: latestVoucher,
          driverName: detail.driver.name,
          vehiclePlate: detail.vehicle.plateNumber,
          destinationName: detail.destinationLocation.name,
          baseUrl,
        });
      }
    }
  }

  const bytes = await pdfDoc.save();
  const safeSpk = sanitizeFilenameSegment(detail.workOrderNumber);
  const safeDate = sanitizeFilenameSegment(detail.orderDate);

  return {
    bytes,
    filename: `SPK-${safeSpk}-${safeDate}.pdf`,
  };
}
