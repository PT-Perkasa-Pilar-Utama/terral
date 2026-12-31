import type { PDFPage } from "pdf-lib";
import {
  PDF_COLORS,
  drawRightAlignedTrackedText,
  drawRoundedRect,
  drawTrackedText,
} from "../pdf/pdf-drawing.helper";
import type { DocumentFonts } from "../pdf/pdf-fonts.helper";
import { formatPdfRupiah } from "../pdf/pdf-format.helper";

export const FOOTER_FONT_SIZE = 7.8;
export const FOOTER_LINE_HEIGHT = 10;
export const SUMMARY_HEIGHT = 69;

type DrawSpkSummaryParams = {
  page: PDFPage;
  fonts: DocumentFonts;
  margin: number;
  width: number;
  endY: number;
  amount: number;
  footerLines: string[];
};

export function drawSpkSummary(params: DrawSpkSummaryParams): void {
  const { page, fonts, margin, width, amount, footerLines } = params;
  const rightEdgeX = margin + width;
  let sectionY = params.endY - 10;
  drawTrackedText(page, {
    text: "RINCIAN UANG JALAN",
    x: margin,
    y: sectionY,
    size: 7.5,
    font: fonts.bold,
    color: PDF_COLORS.brandBlue,
    letterSpacing: 7.5 * 0.05,
  });
  sectionY -= 5;
  page.drawLine({
    start: { x: margin, y: sectionY },
    end: { x: rightEdgeX, y: sectionY },
    thickness: 0.8,
    color: PDF_COLORS.dividerSlate,
  });
  sectionY -= 32;
  drawRoundedRect(page, {
    x: margin,
    y: sectionY - 2,
    width,
    height: 26,
    radius: 5,
    color: PDF_COLORS.panelBg,
    borderColor: PDF_COLORS.dividerSlate,
    borderWidth: 0.9,
  });
  drawTrackedText(page, {
    text: "Total Uang Jalan",
    x: margin + 10,
    y: sectionY + 7,
    size: 9,
    font: fonts.bold,
    color: PDF_COLORS.darkSlate,
  });
  drawRightAlignedTrackedText(page, {
    text: formatPdfRupiah(amount),
    rightX: rightEdgeX - 10,
    y: sectionY + 6.5,
    size: 10.5,
    font: fonts.bold,
    color: PDF_COLORS.brandBlue,
  });
  for (const [index, line] of footerLines.entries()) {
    drawTrackedText(page, {
      text: line,
      x: margin,
      y: sectionY - 22 - index * FOOTER_LINE_HEIGHT,
      size: FOOTER_FONT_SIZE,
      font: fonts.italic,
      color: PDF_COLORS.mutedSlate,
    });
  }
}
