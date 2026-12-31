import type { PDFPage, PDFFont } from "pdf-lib";
import { PDF_COLORS, drawTrackedText } from "../pdf/pdf-drawing.helper";
import type { DocumentFonts } from "../pdf/pdf-fonts.helper";
import { sanitizePdfText } from "../pdf/pdf-format.helper";

const FONT_SIZE = 8.5;
const LINE_HEIGHT = 11.5;
const ROW_GAP = 5.5;

type RowColumnParams = {
  rows: Array<[string, string]>;
  x: number;
  width: number;
  startY: number;
  bottomY: number;
  continuationY: number;
  fonts: DocumentFonts;
  getPage: (index: number) => PDFPage;
};

export type RowColumnEnd = { pageIndex: number; y: number };

export function wrapSpkText(value: string, font: PDFFont, width: number, size: number): string[] {
  const words = (sanitizePdfText(value) || "-").split(" ");
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const combined = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(combined, size) <= width) {
      current = combined;
      continue;
    }
    if (current) lines.push(current);
    current = "";
    for (const character of word) {
      const next = current + character;
      if (current && font.widthOfTextAtSize(next, size) > width) {
        lines.push(current);
        current = character;
      } else {
        current = next;
      }
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function drawSpkRows(params: RowColumnParams): RowColumnEnd {
  const { rows, x, width, fonts, getPage } = params;
  const labelWidth = width * 0.45;
  const valueWidth = width - labelWidth - 2;
  let y = params.startY;
  let pageIndex = 0;
  for (const [label, value] of rows) {
    const labels = wrapSpkText(label, fonts.regular, labelWidth - 4, FONT_SIZE);
    const values = wrapSpkText(value, fonts.semiBold, valueWidth, FONT_SIZE);
    const lineCount = Math.max(labels.length, values.length);
    for (let i = 0; i < lineCount; i += 1) {
      if (y < params.bottomY) {
        pageIndex += 1;
        y = params.continuationY;
      }
      const page = getPage(pageIndex);
      const labelLine = labels[i];
      const valueLine = values[i];
      if (labelLine) {
        drawTrackedText(page, {
          text: labelLine,
          x,
          y,
          size: FONT_SIZE,
          font: fonts.regular,
          color: PDF_COLORS.mutedSlate,
        });
      }
      if (valueLine) {
        drawTrackedText(page, {
          text: valueLine,
          x: x + labelWidth,
          y,
          size: FONT_SIZE,
          font: fonts.semiBold,
          color: PDF_COLORS.darkSlate,
        });
      }
      y -= LINE_HEIGHT;
    }
    y -= ROW_GAP;
  }
  return { pageIndex, y };
}
