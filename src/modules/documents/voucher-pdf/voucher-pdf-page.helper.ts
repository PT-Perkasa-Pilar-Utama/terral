import { rgb } from "pdf-lib";
import type { PDFDocument, PDFFont } from "pdf-lib";
import QRCode from "qrcode";
import { formatManualVoucherCode } from "@/lib/voucher-number";
import type { VoucherStatus, VoucherType } from "../documents.repository";
import {
  A5_LANDSCAPE_SIZE,
  formatPdfDateDDMMYYYY,
  formatPdfRupiah,
  sanitizePdfText,
} from "../pdf/pdf-format.helper";

const BRAND_BLUE = rgb(0.102, 0.294, 0.839);
const DARK_SLATE = rgb(0.059, 0.09, 0.165);
const MUTED_SLATE = rgb(0.392, 0.455, 0.545);
const BORDER_SLATE = rgb(0.796, 0.835, 0.882);
const PANEL_BG = rgb(0.973, 0.98, 0.988);
const ARCHIVE_RED = rgb(0.725, 0.11, 0.11);
const ARCHIVE_BG = rgb(0.996, 0.949, 0.949);

const CARD_MARGIN = 22;
const QR_BOX_SIZE = 92;

export type DrawVoucherPdfPageParams = {
  pdfDoc: PDFDocument;
  font: PDFFont;
  fontBold: PDFFont;
  fontMono: PDFFont;
  voucher: {
    id: string;
    type: VoucherType;
    amount: string;
    qrToken: string;
    status: VoucherStatus;
    issuedAt: Date;
  };
  driverName: string;
  vehiclePlate: string;
  destinationName: string;
  baseUrl: string;
};

function getArchiveBannerLabel(status: VoucherStatus): string | null {
  if (status === "redeemed") {
    return "ARSIP - SUDAH DICAIRKAN";
  }
  if (status === "invalidated") {
    return "ARSIP - TIDAK BERLAKU";
  }
  return null;
}

function drawCenteredText(params: {
  text: string;
  pageWidth: number;
  y: number;
  size: number;
  font: PDFFont;
  color: ReturnType<typeof rgb>;
  draw: (text: string, x: number, y: number, size: number, font: PDFFont) => void;
}): void {
  const width = params.font.widthOfTextAtSize(params.text, params.size);
  const x = (params.pageWidth - width) / 2;
  params.draw(params.text, x, params.y, params.size, params.font);
}

/**
 * Appends a single A5 Landscape voucher page with raster PNG QR and manual voucher code.
 */
export async function drawVoucherPdfPage(params: DrawVoucherPdfPageParams): Promise<void> {
  const { pdfDoc, font, fontBold, fontMono, voucher, baseUrl } = params;
  const page = pdfDoc.addPage(A5_LANDSCAPE_SIZE);
  const { width, height } = page.getSize();

  const cardWidth = width - CARD_MARGIN * 2;
  const cardHeight = height - CARD_MARGIN * 2;
  page.drawRectangle({
    x: CARD_MARGIN,
    y: CARD_MARGIN,
    width: cardWidth,
    height: cardHeight,
    borderColor: BORDER_SLATE,
    borderWidth: 1.5,
  });

  const title =
    voucher.type === "additional" ? "VOUCHER UANG JALAN TAMBAHAN" : "VOUCHER UANG JALAN";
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

  let cursorY = height - CARD_MARGIN - 24;
  drawCenteredText({
    text: title,
    pageWidth: width,
    y: cursorY,
    size: 14,
    font: fontBold,
    color: BRAND_BLUE,
    draw: (t, x, y, s, f) => drawText(t, x, y, s, f, BRAND_BLUE),
  });

  cursorY -= 12;
  page.drawLine({
    start: { x: CARD_MARGIN + 20, y: cursorY },
    end: { x: width - CARD_MARGIN - 20, y: cursorY },
    thickness: 1,
    color: BORDER_SLATE,
  });

  const archiveLabel = getArchiveBannerLabel(voucher.status);
  if (archiveLabel) {
    cursorY -= 20;
    const bannerWidth = 210;
    const bannerX = (width - bannerWidth) / 2;
    page.drawRectangle({
      x: bannerX,
      y: cursorY - 4,
      width: bannerWidth,
      height: 16,
      color: ARCHIVE_BG,
      borderColor: ARCHIVE_RED,
      borderWidth: 1,
    });
    drawCenteredText({
      text: archiveLabel,
      pageWidth: width,
      y: cursorY,
      size: 9,
      font: fontBold,
      color: ARCHIVE_RED,
      draw: (t, x, y, s, f) => drawText(t, x, y, s, f, ARCHIVE_RED),
    });
  }

  const rows: Array<[string, string, boolean]> = [
    ["Nama Sopir", params.driverName, false],
    ["No. Kend.", params.vehiclePlate, false],
    ["Tujuan", params.destinationName, false],
    ["Nilai", formatPdfRupiah(Number(voucher.amount)), true],
    ["Tanggal Cetak", formatPdfDateDDMMYYYY(voucher.issuedAt.toISOString()), false],
  ];

  const labelX = CARD_MARGIN + 34;
  const colonX = CARD_MARGIN + 132;
  const valueX = CARD_MARGIN + 146;
  cursorY -= archiveLabel ? 22 : 24;

  for (const [label, value, highlight] of rows) {
    drawText(label, labelX, cursorY, 10, font, MUTED_SLATE);
    drawText(":", colonX, cursorY, 10, font, MUTED_SLATE);
    drawText(
      value,
      valueX,
      cursorY,
      highlight ? 12 : 10,
      fontBold,
      highlight ? BRAND_BLUE : DARK_SLATE,
    );
    cursorY -= 18;
  }

  const redirectUrl = `${baseUrl}/api/v1/documents/vouchers/${voucher.id}/redeem?t=${voucher.qrToken}`;
  const qrBuffer = await QRCode.toBuffer(redirectUrl, {
    type: "png",
    margin: 1,
    width: 220,
  });
  const qrImage = await pdfDoc.embedPng(qrBuffer);

  const qrPanelX = (width - QR_BOX_SIZE) / 2;
  const qrPanelY = CARD_MARGIN + 64;
  page.drawRectangle({
    x: qrPanelX - 4,
    y: qrPanelY - 4,
    width: QR_BOX_SIZE + 8,
    height: QR_BOX_SIZE + 8,
    color: PANEL_BG,
    borderColor: BORDER_SLATE,
    borderWidth: 1,
  });
  page.drawImage(qrImage, {
    x: qrPanelX,
    y: qrPanelY,
    width: QR_BOX_SIZE,
    height: QR_BOX_SIZE,
  });

  const voucherCode = formatManualVoucherCode(voucher.id);
  drawCenteredText({
    text: `Kode Voucher: ${voucherCode}`,
    pageWidth: width,
    y: qrPanelY - 16,
    size: 9.5,
    font: fontMono,
    color: DARK_SLATE,
    draw: (t, x, y, s, f) => drawText(t, x, y, s, f, DARK_SLATE),
  });

  drawCenteredText({
    text: 'SCAN DAN KLIK "OK" UNTUK MENGGUNAKAN',
    pageWidth: width,
    y: CARD_MARGIN + 34,
    size: 7.5,
    font: fontBold,
    color: MUTED_SLATE,
    draw: (t, x, y, s, f) => drawText(t, x, y, s, f, MUTED_SLATE),
  });
  drawCenteredText({
    text: "UANG DIBERIKAN SAAT KETERANGAN BERHASIL MUNCUL",
    pageWidth: width,
    y: CARD_MARGIN + 23,
    size: 7,
    font,
    color: MUTED_SLATE,
    draw: (t, x, y, s, f) => drawText(t, x, y, s, f, MUTED_SLATE),
  });
  drawCenteredText({
    text: "JANGAN SAMPAI HILANG",
    pageWidth: width,
    y: CARD_MARGIN + 9,
    size: 10,
    font: fontBold,
    color: BRAND_BLUE,
    draw: (t, x, y, s, f) => drawText(t, x, y, s, f, BRAND_BLUE),
  });
}
