import { describe, it, expect } from "bun:test";
import { PDFDocument } from "pdf-lib";
import {
  PDF_COLORS,
  drawCenteredTrackedText,
  drawRightAlignedTrackedText,
  drawRoundedRect,
  drawTrackedText,
  measureTrackedTextWidth,
  wrapPdfLines,
} from "./pdf-drawing.helper";
import { embedDocumentFonts } from "./pdf-fonts.helper";
import { A5_LANDSCAPE_SIZE } from "./pdf-format.helper";

describe("pdf-fonts.helper", () => {
  it("embeds bundled Open Sans and Inconsolata fonts instead of StandardFonts fallback", async () => {
    const pdfDoc = await PDFDocument.create();
    const fonts = await embedDocumentFonts(pdfDoc);

    expect(fonts.regular.name).toContain("OpenSans");
    expect(fonts.medium.name).toContain("OpenSans");
    expect(fonts.semiBold.name).toContain("OpenSans");
    expect(fonts.bold.name).toContain("OpenSans");
    expect(fonts.extraBold.name).toContain("OpenSans");
    expect(fonts.italic.name).toContain("OpenSans");
    expect(fonts.monoBold.name).toContain("Inconsolata");
  });
});

describe("pdf-drawing.helper", () => {
  it("wraps long text cleanly and falls back to dash for empty input", async () => {
    const pdfDoc = await PDFDocument.create();
    const fonts = await embedDocumentFonts(pdfDoc);

    expect(wrapPdfLines("", fonts.regular, 10, 100)).toEqual(["-"]);
    const wrapped = wrapPdfLines("PT Pembangunan Berkah Indonesia - PBI", fonts.semiBold, 8.5, 95);
    expect(wrapped.length).toBeGreaterThan(1);
    expect(wrapped.join(" ")).toBe("PT Pembangunan Berkah Indonesia - PBI");
  });

  it("includes letter spacing in tracked text width measurement", async () => {
    const pdfDoc = await PDFDocument.create();
    const fonts = await embedDocumentFonts(pdfDoc);

    const base = measureTrackedTextWidth("VOUCHER", fonts.extraBold, 14, 0);
    const tracked = measureTrackedTextWidth("VOUCHER", fonts.extraBold, 14, 0.7);

    expect(tracked).toBeCloseTo(base + 6 * 0.7, 5);
  });

  it("renders rounded rectangles and tracked text into a valid PDF document", async () => {
    const pdfDoc = await PDFDocument.create();
    const fonts = await embedDocumentFonts(pdfDoc);
    const page = pdfDoc.addPage(A5_LANDSCAPE_SIZE);

    drawRoundedRect(page, {
      x: 24,
      y: 24,
      width: 300,
      height: 150,
      radius: 8,
      color: PDF_COLORS.white,
      borderColor: PDF_COLORS.pureBlack,
      borderWidth: 1.6,
      borderDashArray: [4, 3],
    });
    drawTrackedText(page, {
      text: "Nama Sopir",
      x: 40,
      y: 120,
      size: 10.5,
      font: fonts.medium,
      color: PDF_COLORS.labelSlate,
    });
    drawCenteredTrackedText(page, {
      text: "VOUCHER UANG JALAN",
      centerAreaX: 24,
      centerAreaWidth: 300,
      y: 150,
      size: 14.5,
      font: fonts.extraBold,
      color: PDF_COLORS.brandBlue,
      letterSpacing: 0.725,
    });
    drawRightAlignedTrackedText(page, {
      text: "No. SPK: 261127-0001",
      rightX: 310,
      y: 80,
      size: 9.2,
      font: fonts.monoBold,
      color: PDF_COLORS.darkSlate,
    });

    const bytes = await pdfDoc.save();
    const reloaded = await PDFDocument.load(bytes);
    expect(reloaded.getPageCount()).toBe(1);
  });
});
