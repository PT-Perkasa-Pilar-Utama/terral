import type { PDFDocument } from "pdf-lib";
import type { WorkOrderPrintRow } from "../documents.repository";
import {
  PDF_COLORS,
  drawRightAlignedTrackedText,
  drawRoundedRect,
  drawTrackedText,
  measureTrackedTextWidth,
  wrapPdfLines,
} from "../pdf/pdf-drawing.helper";
import type { DocumentFonts } from "../pdf/pdf-fonts.helper";
import {
  A5_PORTRAIT_SIZE,
  formatPdfDateDDMMYYYY,
  formatPdfRupiah,
  sanitizePdfText,
} from "../pdf/pdf-format.helper";

const PAGE_MARGIN = 28; // ~10mm matching `@page { size: A5 portrait; margin: 10mm; }`
const COLUMN_GAP = 16;

export type DrawSpkCopyPageParams = {
  pdfDoc: PDFDocument;
  fonts: DocumentFonts;
  detail: WorkOrderPrintRow;
  totalTravelAllowance: number;
  copyTitle: string;
  printedByInfo: string;
};

/**
 * Appends one A5 Portrait SPK copy page visually matching `work-order-print.service.ts` `@media print`,
 * using raw `detail.workOrderNumber` (BE-CR-11 invariant).
 */
export function drawSpkCopyPage(params: DrawSpkCopyPageParams): void {
  const { pdfDoc, fonts, detail, totalTravelAllowance } = params;
  const page = pdfDoc.addPage(A5_PORTRAIT_SIZE);
  const { width, height } = page.getSize();
  const contentWidth = width - PAGE_MARGIN * 2;
  const rightEdgeX = width - PAGE_MARGIN;

  let cursorY = height - PAGE_MARGIN - 12;

  // Copy badge (matches `@media print .copy-badge`: white bg, 1px solid #000, rounded 4px)
  const badgeText = sanitizePdfText(params.copyTitle);
  const badgeFontSize = 7.5;
  const badgeWidth = measureTrackedTextWidth(badgeText, fonts.bold, badgeFontSize) + 14;
  drawRoundedRect(page, {
    x: PAGE_MARGIN,
    y: cursorY - 4.5,
    width: badgeWidth,
    height: 16,
    radius: 3,
    color: PDF_COLORS.white,
    borderColor: PDF_COLORS.pureBlack,
    borderWidth: 0.9,
  });
  drawTrackedText(page, {
    text: badgeText,
    x: PAGE_MARGIN + 7,
    y: cursorY,
    size: badgeFontSize,
    font: fonts.bold,
    color: PDF_COLORS.pureBlack,
  });

  // Header
  cursorY -= 26;
  drawTrackedText(page, {
    text: "PT BANGUN DJAJA SENTOSA",
    x: PAGE_MARGIN,
    y: cursorY,
    size: 13.5,
    font: fonts.extraBold,
    color: PDF_COLORS.darkSlate,
    letterSpacing: 13.5 * 0.025,
  });
  drawTrackedText(page, {
    text: "LOGISTICS & TRANSPORTATION SERVICES",
    x: PAGE_MARGIN,
    y: cursorY - 12,
    size: 7.2,
    font: fonts.regular,
    color: PDF_COLORS.mutedSlate,
    letterSpacing: 7.2 * 0.05,
  });

  drawRightAlignedTrackedText(page, {
    text: "SURAT PERINTAH KERJA",
    rightX: rightEdgeX,
    y: cursorY + 1,
    size: 10.5,
    font: fonts.bold,
    color: PDF_COLORS.brandBlue,
    letterSpacing: 10.5 * 0.025,
  });
  drawRightAlignedTrackedText(page, {
    text: `No. SPK: ${detail.workOrderNumber}`,
    rightX: rightEdgeX,
    y: cursorY - 12,
    size: 9.2,
    font: fonts.monoBold,
    color: PDF_COLORS.darkSlate,
  });

  cursorY -= 21;
  page.drawLine({
    start: { x: PAGE_MARGIN, y: cursorY },
    end: { x: rightEdgeX, y: cursorY },
    thickness: 1.6,
    color: PDF_COLORS.brandBlue,
  });

  // Two-column section titles
  cursorY -= 20;
  const colWidth = (contentWidth - COLUMN_GAP) / 2;
  const leftX = PAGE_MARGIN;
  const rightX = PAGE_MARGIN + colWidth + COLUMN_GAP;

  drawTrackedText(page, {
    text: "INFORMASI ORDER & RUTE",
    x: leftX,
    y: cursorY,
    size: 7.5,
    font: fonts.bold,
    color: PDF_COLORS.brandBlue,
    letterSpacing: 7.5 * 0.05,
  });
  drawTrackedText(page, {
    text: "KENDARAAN, DRIVER & DOKUMEN",
    x: rightX,
    y: cursorY,
    size: 7.5,
    font: fonts.bold,
    color: PDF_COLORS.brandBlue,
    letterSpacing: 7.5 * 0.05,
  });

  cursorY -= 5;
  page.drawLine({
    start: { x: leftX, y: cursorY },
    end: { x: leftX + colWidth, y: cursorY },
    thickness: 0.8,
    color: PDF_COLORS.dividerSlate,
  });
  page.drawLine({
    start: { x: rightX, y: cursorY },
    end: { x: rightX + colWidth, y: cursorY },
    thickness: 0.8,
    color: PDF_COLORS.dividerSlate,
  });

  const formattedOrderDate = formatPdfDateDDMMYYYY(detail.orderDate);
  const formattedOrderType =
    detail.orderType === "trucking_material" ? "Trucking & Material" : "Trucking Only";
  const formattedVehicleType = detail.vehicleType === "internal" ? "Internal" : "Eksternal";
  const customerLabel = `${detail.customer.name} - ${detail.customer.inisial}`;

  const leftRows: Array<[string, string]> = [
    ["Tanggal SPK", formattedOrderDate],
    ["Jenis Order", formattedOrderType],
    ["Pelanggan", customerLabel],
    ["Material", detail.material?.name ?? "-"],
    ["Lokasi Asal", detail.originLocation.name],
    ["Lokasi Tujuan", detail.destinationLocation.name],
  ];

  const rightRows: Array<[string, string]> = [
    ["Kategori Kendaraan", formattedVehicleType],
    ["Nopol Kendaraan", detail.vehicle.plateNumber],
    ["Nama Sopir", detail.driver.name],
    ["No. Surat Jalan", detail.deliveryNoteNumber],
    ["Nomor DO", detail.deliveryOrderNumber ?? "-"],
  ];

  const drawColumnRows = (rows: Array<[string, string]>, baseX: number, startY: number): number => {
    const labelW = colWidth * 0.45;
    const valMaxW = colWidth - labelW - 2;
    let y = startY;
    for (const [label, value] of rows) {
      const labelLines = wrapPdfLines(label, fonts.regular, 8.5, labelW - 4);
      const valueLines = wrapPdfLines(value, fonts.semiBold, 8.5, valMaxW);
      const lineCount = Math.max(labelLines.length, valueLines.length);

      for (let i = 0; i < lineCount; i += 1) {
        const labelLine = labelLines[i];
        const valueLine = valueLines[i];
        if (labelLine) {
          drawTrackedText(page, {
            text: labelLine,
            x: baseX,
            y,
            size: 8.5,
            font: fonts.regular,
            color: PDF_COLORS.mutedSlate,
          });
        }
        if (valueLine) {
          drawTrackedText(page, {
            text: valueLine,
            x: baseX + labelW,
            y,
            size: 8.5,
            font: fonts.semiBold,
            color: PDF_COLORS.darkSlate,
          });
        }
        y -= 11.5;
      }
      y -= 5.5;
    }
    return y;
  };

  cursorY -= 15;
  const leftEndY = drawColumnRows(leftRows, leftX, cursorY);
  const rightEndY = drawColumnRows(rightRows, rightX, cursorY);

  // Travel allowance section
  let sectionY = Math.min(leftEndY, rightEndY) - 10;
  drawTrackedText(page, {
    text: "RINCIAN UANG JALAN",
    x: PAGE_MARGIN,
    y: sectionY,
    size: 7.5,
    font: fonts.bold,
    color: PDF_COLORS.brandBlue,
    letterSpacing: 7.5 * 0.05,
  });
  sectionY -= 5;
  page.drawLine({
    start: { x: PAGE_MARGIN, y: sectionY },
    end: { x: rightEdgeX, y: sectionY },
    thickness: 0.8,
    color: PDF_COLORS.dividerSlate,
  });

  sectionY -= 32;
  drawRoundedRect(page, {
    x: PAGE_MARGIN,
    y: sectionY - 2,
    width: contentWidth,
    height: 26,
    radius: 5,
    color: PDF_COLORS.panelBg,
    borderColor: PDF_COLORS.dividerSlate,
    borderWidth: 0.9,
  });
  drawTrackedText(page, {
    text: "Total Uang Jalan",
    x: PAGE_MARGIN + 10,
    y: sectionY + 7,
    size: 9,
    font: fonts.bold,
    color: PDF_COLORS.darkSlate,
  });
  drawRightAlignedTrackedText(page, {
    text: formatPdfRupiah(totalTravelAllowance),
    rightX: rightEdgeX - 10,
    y: sectionY + 6.5,
    size: 10.5,
    font: fonts.bold,
    color: PDF_COLORS.brandBlue,
  });

  // Printed by footer
  drawTrackedText(page, {
    text: `Dicetak oleh: ${params.printedByInfo}`,
    x: PAGE_MARGIN,
    y: sectionY - 22,
    size: 7.8,
    font: fonts.italic,
    color: PDF_COLORS.mutedSlate,
  });
}
