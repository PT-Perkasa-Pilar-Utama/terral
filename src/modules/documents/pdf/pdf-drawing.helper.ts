import { popGraphicsState, pushGraphicsState, rgb, setCharacterSpacing } from "pdf-lib";
import type { Color, PDFFont, PDFPage } from "pdf-lib";
import { sanitizePdfText } from "./pdf-format.helper";

/**
 * Shared palette matching the HTML print templates (`voucher-html-template.ts` and `work-order-print.service.ts`).
 */
export const PDF_COLORS = {
  brandBlue: rgb(0.102, 0.294, 0.839), // #1a4bd6
  pureBlack: rgb(0, 0, 0), // #000000
  white: rgb(1, 1, 1), // #ffffff
  darkSlate: rgb(0.059, 0.09, 0.165), // #0f172a
  labelSlate: rgb(0.278, 0.333, 0.412), // #475569
  mutedSlate: rgb(0.392, 0.455, 0.545), // #64748b
  dividerSlate: rgb(0.886, 0.91, 0.941), // #e2e8f0
  qrBorderSlate: rgb(0.796, 0.835, 0.882), // #cbd5e1
  panelBg: rgb(0.973, 0.98, 0.988), // #f8fafc
} as const;

export type DrawRoundedRectParams = {
  x: number;
  y: number;
  width: number;
  height: number;
  radius: number;
  color?: Color;
  borderColor?: Color;
  borderWidth?: number;
  borderDashArray?: number[];
};

export type DrawTrackedTextParams = {
  text: string;
  x: number;
  y: number;
  size: number;
  font: PDFFont;
  color: Color;
  letterSpacing?: number;
};

/**
 * Builds an SVG path string for a rectangle with uniform corner radius.
 * Note: pdf-lib's `drawSvgPath` anchors (0, 0) at (x, y) and draws downward along +Y.
 */
function buildRoundedRectSvgPath(width: number, height: number, radius: number): string {
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  const w = width;
  const h = height;
  return [
    `M ${r} 0`,
    `L ${w - r} 0`,
    `Q ${w} 0 ${w} ${r}`,
    `L ${w} ${h - r}`,
    `Q ${w} ${h} ${w - r} ${h}`,
    `L ${r} ${h}`,
    `Q 0 ${h} 0 ${h - r}`,
    `L 0 ${r}`,
    `Q 0 0 ${r} 0`,
    "Z",
  ].join(" ");
}

/**
 * Draws a rounded rectangle anchored at bottom-left PDF coordinates (x, y).
 */
export function drawRoundedRect(page: PDFPage, params: DrawRoundedRectParams): void {
  const path = buildRoundedRectSvgPath(params.width, params.height, params.radius);
  page.drawSvgPath(path, {
    x: params.x,
    y: params.y + params.height,
    ...(params.color ? { color: params.color } : {}),
    ...(params.borderColor ? { borderColor: params.borderColor } : {}),
    ...(params.borderWidth !== undefined ? { borderWidth: params.borderWidth } : {}),
    ...(params.borderDashArray ? { borderDashArray: params.borderDashArray } : {}),
  });
}

/**
 * Word-wraps sanitized text so each line fits within `maxWidth` at the given font and size.
 */
export function wrapPdfLines(
  text: string,
  font: PDFFont,
  size: number,
  maxWidth: number,
): string[] {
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
 * Computes rendered text width including optional PDF character spacing (in pt).
 */
export function measureTrackedTextWidth(
  text: string,
  font: PDFFont,
  size: number,
  letterSpacing = 0,
): number {
  const clean = sanitizePdfText(text);
  const baseWidth = font.widthOfTextAtSize(clean, size);
  if (letterSpacing === 0 || clean.length <= 1) {
    return baseWidth;
  }
  return baseWidth + (clean.length - 1) * letterSpacing;
}

/**
 * Draws text with optional PDF character spacing (`Tc`) while keeping text searchable/selectable.
 */
export function drawTrackedText(page: PDFPage, params: DrawTrackedTextParams): void {
  const clean = sanitizePdfText(params.text);
  const letterSpacing = params.letterSpacing ?? 0;

  if (letterSpacing !== 0) {
    page.pushOperators(pushGraphicsState(), setCharacterSpacing(letterSpacing));
  }

  page.drawText(clean, {
    x: params.x,
    y: params.y,
    size: params.size,
    font: params.font,
    color: params.color,
  });

  if (letterSpacing !== 0) {
    page.pushOperators(popGraphicsState());
  }
}

/**
 * Draws horizontally centered text across `centerAreaWidth` starting at `centerAreaX`.
 */
export function drawCenteredTrackedText(
  page: PDFPage,
  params: Omit<DrawTrackedTextParams, "x"> & { centerAreaX?: number; centerAreaWidth: number },
): void {
  const clean = sanitizePdfText(params.text);
  const textWidth = measureTrackedTextWidth(clean, params.font, params.size, params.letterSpacing);
  const x = (params.centerAreaX ?? 0) + (params.centerAreaWidth - textWidth) / 2;
  drawTrackedText(page, {
    text: clean,
    x,
    y: params.y,
    size: params.size,
    font: params.font,
    color: params.color,
    ...(params.letterSpacing !== undefined ? { letterSpacing: params.letterSpacing } : {}),
  });
}

/**
 * Draws right-aligned text ending at `rightX`.
 */
export function drawRightAlignedTrackedText(
  page: PDFPage,
  params: Omit<DrawTrackedTextParams, "x"> & { rightX: number },
): void {
  const clean = sanitizePdfText(params.text);
  const textWidth = measureTrackedTextWidth(clean, params.font, params.size, params.letterSpacing);
  drawTrackedText(page, {
    text: clean,
    x: params.rightX - textWidth,
    y: params.y,
    size: params.size,
    font: params.font,
    color: params.color,
    ...(params.letterSpacing !== undefined ? { letterSpacing: params.letterSpacing } : {}),
  });
}
