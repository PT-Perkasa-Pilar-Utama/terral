import type { PDFDocument, PDFPage } from "pdf-lib";
import type { WorkOrderPrintRow } from "../documents.repository";
import {
  PDF_COLORS,
  drawRightAlignedTrackedText,
  drawRoundedRect,
  drawTrackedText,
  measureTrackedTextWidth,
} from "../pdf/pdf-drawing.helper";
import { drawSpkRows, wrapSpkText } from "./work-order-pdf-rows.helper";
import {
  drawSpkSummary,
  FOOTER_FONT_SIZE,
  FOOTER_LINE_HEIGHT,
  SUMMARY_HEIGHT,
} from "./work-order-pdf-summary.helper";
import type { DocumentFonts } from "../pdf/pdf-fonts.helper";
import {
  A5_LANDSCAPE_SIZE,
  formatPdfDateDDMMYYYY,
  sanitizePdfText,
} from "../pdf/pdf-format.helper";

const PAGE_MARGIN = 28; // ~10mm matching the HTML print margin
const MIN_TEXT_BASELINE = PAGE_MARGIN + 10;
const COLUMN_GAP = 16;
const CONTINUATION_TOP_OFFSET = 48;

export type DrawSpkCopyPageParams = {
  pdfDoc: PDFDocument;
  fonts: DocumentFonts;
  detail: WorkOrderPrintRow;
  totalTravelAllowance: number;
  copyTitle: string;
  printedByInfo: string;
};

/**
 * Appends an A5 landscape SPK copy, adding continuation pages when needed.
 * Uses raw `detail.workOrderNumber` (BE-CR-11 invariant).
 */
export function drawSpkCopyPage(params: DrawSpkCopyPageParams): void {
  const { pdfDoc, fonts, detail, totalTravelAllowance } = params;
  let page = pdfDoc.addPage(A5_LANDSCAPE_SIZE);
  const pages: PDFPage[] = [page];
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

  const getPage = (index: number): PDFPage => {
    const existing = pages[index];
    if (existing) return existing;
    const continuation = pdfDoc.addPage(A5_LANDSCAPE_SIZE);
    pages.push(continuation);
    drawTrackedText(continuation, {
      text: `${badgeText} - LANJUTAN`,
      x: PAGE_MARGIN,
      y: height - PAGE_MARGIN - 8,
      size: badgeFontSize,
      font: fonts.bold,
      color: PDF_COLORS.pureBlack,
    });
    return continuation;
  };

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
  const customerLabel = detail.customer.name;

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

  cursorY -= 15;
  const common = {
    width: colWidth,
    startY: cursorY,
    bottomY: MIN_TEXT_BASELINE,
    continuationY: height - PAGE_MARGIN - CONTINUATION_TOP_OFFSET,
    fonts,
    getPage,
  };
  const leftEnd = drawSpkRows({ ...common, rows: leftRows, x: leftX });
  const rightEnd = drawSpkRows({ ...common, rows: rightRows, x: rightX });
  let lastPageIndex = Math.max(leftEnd.pageIndex, rightEnd.pageIndex);
  let endY = Math.min(leftEnd.y, rightEnd.y);
  if (leftEnd.pageIndex > rightEnd.pageIndex) endY = leftEnd.y;
  if (rightEnd.pageIndex > leftEnd.pageIndex) endY = rightEnd.y;
  const footerLines = wrapSpkText(
    `Dicetak oleh: ${params.printedByInfo}`,
    fonts.italic,
    contentWidth,
    FOOTER_FONT_SIZE,
  );
  const footerSpace = SUMMARY_HEIGHT + (footerLines.length - 1) * FOOTER_LINE_HEIGHT;
  if (endY - footerSpace < MIN_TEXT_BASELINE) {
    lastPageIndex += 1;
    endY = common.continuationY;
  }
  page = getPage(lastPageIndex);

  drawSpkSummary({
    page,
    fonts,
    margin: PAGE_MARGIN,
    width: contentWidth,
    endY,
    amount: totalTravelAllowance,
    footerLines,
  });
}
