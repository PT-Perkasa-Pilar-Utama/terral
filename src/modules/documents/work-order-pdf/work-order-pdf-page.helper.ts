import { rgb } from "pdf-lib";
import type { PDFDocument, PDFFont } from "pdf-lib";
import type { WorkOrderPrintRow } from "../documents.repository";
import {
  A5_PORTRAIT_SIZE,
  formatPdfDateDDMMYYYY,
  formatPdfRupiah,
  sanitizePdfText,
} from "../pdf/pdf-format.helper";

const BRAND_BLUE = rgb(0.102, 0.294, 0.839);
const DARK_SLATE = rgb(0.059, 0.09, 0.165);
const MUTED_SLATE = rgb(0.392, 0.455, 0.545);
const BORDER_SLATE = rgb(0.796, 0.835, 0.882);
const PANEL_BG = rgb(0.973, 0.98, 0.988);

const PAGE_MARGIN = 22;
const COLUMN_GAP = 14;

export type DrawSpkCopyPageParams = {
  pdfDoc: PDFDocument;
  font: PDFFont;
  fontBold: PDFFont;
  fontItalic: PDFFont;
  detail: WorkOrderPrintRow;
  totalTravelAllowance: number;
  copyTitle: string;
  printedByInfo: string;
};

function wrapLines(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const clean = sanitizePdfText(text);
  if (clean.length === 0) return ["-"];
  const words = clean.split(" ");
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/**
 * Appends one A5 Portrait SPK copy page using raw detail.workOrderNumber (BE-CR-11 invariant).
 */
export function drawSpkCopyPage(params: DrawSpkCopyPageParams): void {
  const { pdfDoc, font, fontBold, fontItalic, detail, totalTravelAllowance } = params;
  const page = pdfDoc.addPage(A5_PORTRAIT_SIZE);
  const { width, height } = page.getSize();
  const contentWidth = width - PAGE_MARGIN * 2;

  const drawText = (
    text: string,
    x: number,
    y: number,
    size: number,
    usedFont: PDFFont,
    color = DARK_SLATE,
  ): void => {
    page.drawText(sanitizePdfText(text), { x, y, size, font: usedFont, color });
  };

  let cursorY = height - PAGE_MARGIN - 10;

  // Copy badge
  const badgeText = sanitizePdfText(params.copyTitle);
  const badgeWidth = fontBold.widthOfTextAtSize(badgeText, 7.5) + 12;
  page.drawRectangle({
    x: PAGE_MARGIN,
    y: cursorY - 4,
    width: badgeWidth,
    height: 15,
    color: PANEL_BG,
    borderColor: BORDER_SLATE,
    borderWidth: 0.8,
  });
  drawText(badgeText, PAGE_MARGIN + 6, cursorY, 7.5, fontBold, MUTED_SLATE);

  // Header
  cursorY -= 26;
  drawText("PT BANGUN DJAJA SENTOSA", PAGE_MARGIN, cursorY, 12, fontBold, DARK_SLATE);
  drawText("LOGISTICS & TRANSPORTATION SERVICES", PAGE_MARGIN, cursorY - 11, 7, font, MUTED_SLATE);

  const rightTitle = "SURAT PERINTAH KERJA";
  const rightSpk = `No. SPK: ${detail.workOrderNumber}`;
  const titleWidth = fontBold.widthOfTextAtSize(rightTitle, 10.5);
  const spkWidth = fontBold.widthOfTextAtSize(rightSpk, 9);
  drawText(rightTitle, width - PAGE_MARGIN - titleWidth, cursorY, 10.5, fontBold, BRAND_BLUE);
  drawText(rightSpk, width - PAGE_MARGIN - spkWidth, cursorY - 12, 9, fontBold, DARK_SLATE);

  cursorY -= 20;
  page.drawLine({
    start: { x: PAGE_MARGIN, y: cursorY },
    end: { x: width - PAGE_MARGIN, y: cursorY },
    thickness: 1.5,
    color: BRAND_BLUE,
  });

  // Two-column section titles
  cursorY -= 18;
  const colWidth = (contentWidth - COLUMN_GAP) / 2;
  const leftX = PAGE_MARGIN;
  const rightX = PAGE_MARGIN + colWidth + COLUMN_GAP;

  drawText("INFORMASI ORDER & RUTE", leftX, cursorY, 8, fontBold, BRAND_BLUE);
  drawText("KENDARAAN, DRIVER & DOKUMEN", rightX, cursorY, 8, fontBold, BRAND_BLUE);
  cursorY -= 5;
  page.drawLine({
    start: { x: leftX, y: cursorY },
    end: { x: leftX + colWidth, y: cursorY },
    thickness: 0.75,
    color: BORDER_SLATE,
  });
  page.drawLine({
    start: { x: rightX, y: cursorY },
    end: { x: rightX + colWidth, y: cursorY },
    thickness: 0.75,
    color: BORDER_SLATE,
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
    ["Jenis Kend.", formattedVehicleType],
    ["Nopol", detail.vehicle.plateNumber],
    ["Nama Sopir", detail.driver.name],
    ["No. Surat Jalan", detail.deliveryNoteNumber],
    ["Nomor DO", detail.deliveryOrderNumber ?? "-"],
  ];

  const drawColumnRows = (rows: Array<[string, string]>, baseX: number, startY: number): number => {
    const labelW = 68;
    const valMaxW = colWidth - labelW - 4;
    let y = startY;
    for (const [label, value] of rows) {
      drawText(label, baseX, y, 8, font, MUTED_SLATE);
      const lines = wrapLines(value, fontBold, 8, valMaxW);
      for (const line of lines) {
        drawText(line, baseX + labelW, y, 8, fontBold, DARK_SLATE);
        y -= 11;
      }
      y -= 5;
    }
    return y;
  };

  cursorY -= 14;
  const leftEndY = drawColumnRows(leftRows, leftX, cursorY);
  const rightEndY = drawColumnRows(rightRows, rightX, cursorY);

  // Travel allowance section
  let sectionY = Math.min(leftEndY, rightEndY) - 10;
  drawText("RINCIAN UANG JALAN", PAGE_MARGIN, sectionY, 8, fontBold, BRAND_BLUE);
  sectionY -= 5;
  page.drawLine({
    start: { x: PAGE_MARGIN, y: sectionY },
    end: { x: width - PAGE_MARGIN, y: sectionY },
    thickness: 0.75,
    color: BORDER_SLATE,
  });

  sectionY -= 26;
  page.drawRectangle({
    x: PAGE_MARGIN,
    y: sectionY - 4,
    width: contentWidth,
    height: 24,
    color: PANEL_BG,
    borderColor: BORDER_SLATE,
    borderWidth: 0.8,
  });
  drawText("Total Uang Jalan", PAGE_MARGIN + 10, sectionY + 4, 9, fontBold, DARK_SLATE);
  const amountText = formatPdfRupiah(totalTravelAllowance);
  const amountWidth = fontBold.widthOfTextAtSize(amountText, 11);
  drawText(
    amountText,
    width - PAGE_MARGIN - 10 - amountWidth,
    sectionY + 3,
    11,
    fontBold,
    BRAND_BLUE,
  );

  // Printed by footer
  drawText(
    `Dicetak oleh: ${params.printedByInfo}`,
    PAGE_MARGIN,
    sectionY - 22,
    8,
    fontItalic,
    MUTED_SLATE,
  );
}
