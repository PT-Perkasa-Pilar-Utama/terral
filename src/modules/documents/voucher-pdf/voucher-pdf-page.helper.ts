import type { PDFDocument } from "pdf-lib";
import QRCode from "qrcode";
import { formatManualVoucherCode } from "@/lib/voucher-number";
import type { VoucherStatus, VoucherType } from "../documents.repository";
import {
  PDF_COLORS,
  drawCenteredTrackedText,
  drawRoundedRect,
  drawTrackedText,
  measureTrackedTextWidth,
  wrapPdfLines,
} from "../pdf/pdf-drawing.helper";
import type { DocumentFonts } from "../pdf/pdf-fonts.helper";
import {
  A5_LANDSCAPE_SIZE,
  formatPdfDateDDMMYYYY,
  formatPdfRupiah,
} from "../pdf/pdf-format.helper";

const CARD_MARGIN_X = 24;
const CARD_PADDING_X = 18;
const CARD_BORDER_RADIUS = 8;
const QR_PADDING = 6;

export type DrawVoucherPdfPageParams = {
  pdfDoc: PDFDocument;
  fonts: DocumentFonts;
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

/**
 * Appends a single A5 Landscape voucher page visually matching `voucher-html-template.ts` `@media print`,
 * with embedded sans/mono fonts, rounded black border, dashed dividers, raster PNG QR, and manual voucher code.
 */
export async function drawVoucherPdfPage(params: DrawVoucherPdfPageParams): Promise<void> {
  const { pdfDoc, fonts, voucher, baseUrl } = params;
  const page = pdfDoc.addPage(A5_LANDSCAPE_SIZE);
  const { width, height } = page.getSize();

  const cardWidth = width - CARD_MARGIN_X * 2;
  const innerWidth = cardWidth - CARD_PADDING_X * 2;
  const innerLeftX = CARD_MARGIN_X + CARD_PADDING_X;
  const colonX = innerLeftX + innerWidth * 0.375;
  const valueX = innerLeftX + innerWidth * 0.4;
  const valueMaxWidth = innerWidth * 0.6;

  const archiveLabel = getArchiveBannerLabel(voucher.status);
  const qrSize = archiveLabel ? 98 : 112;
  const qrBoxSize = qrSize + QR_PADDING * 2;

  const rawRows: Array<{ label: string; value: string; highlight: boolean }> = [
    { label: "Nama Sopir", value: params.driverName, highlight: false },
    { label: "No. Kend.", value: params.vehiclePlate, highlight: false },
    { label: "Tujuan", value: params.destinationName, highlight: false },
    { label: "Nilai", value: formatPdfRupiah(Number(voucher.amount)), highlight: true },
    {
      label: "Tanggal Cetak",
      value: formatPdfDateDDMMYYYY(voucher.issuedAt.toISOString()),
      highlight: false,
    },
  ];

  const wrappedRows = rawRows.map((row) => {
    const size = row.highlight ? 14 : 10.5;
    const lines = wrapPdfLines(row.value, fonts.bold, size, valueMaxWidth);
    const step = row.highlight ? 21 : 18;
    return { ...row, size, lines, step };
  });

  const extraWrappedLines = wrappedRows.reduce(
    (acc, r) => acc + Math.max(0, r.lines.length - 1),
    0,
  );
  const tableHeight = wrappedRows.reduce((acc, r) => acc + r.step, 0) + extraWrappedLines * 13;
  const archiveHeight = archiveLabel ? 24 : 0;

  // Tight, vertically symmetrical card height matching the HTML `@media print` card proportions
  const cardHeight = Math.min(
    height - 20,
    26 + 9 + archiveHeight + 20 + tableHeight - 8 + qrBoxSize + 15 + 16 + 11.5 + 19 + 18,
  );
  const cardY = (height - cardHeight) / 2;
  const cardTopY = cardY + cardHeight;

  // Outer card: rounded 2px solid black border (matches `@media print .voucher-card`)
  drawRoundedRect(page, {
    x: CARD_MARGIN_X,
    y: cardY,
    width: cardWidth,
    height: cardHeight,
    radius: CARD_BORDER_RADIUS,
    color: PDF_COLORS.white,
    borderColor: PDF_COLORS.pureBlack,
    borderWidth: 1.6,
  });

  const title =
    voucher.type === "additional" ? "VOUCHER UANG JALAN TAMBAHAN" : "VOUCHER UANG JALAN";
  let cursorY = cardTopY - 26;
  drawCenteredTrackedText(page, {
    text: title,
    centerAreaX: CARD_MARGIN_X,
    centerAreaWidth: cardWidth,
    y: cursorY,
    size: 14.5,
    font: fonts.extraBold,
    color: PDF_COLORS.brandBlue,
    letterSpacing: 14.5 * 0.05,
  });

  // Dashed divider line under title (matches `border-bottom: 2px dashed #e2e8f0`)
  cursorY -= 9;
  page.drawLine({
    start: { x: innerLeftX, y: cursorY },
    end: { x: innerLeftX + innerWidth, y: cursorY },
    thickness: 1.5,
    color: PDF_COLORS.dividerSlate,
    dashArray: [5, 3],
  });

  // Archive badge when status !== "active" (matches `@media print .archive-badge`)
  if (archiveLabel) {
    cursorY -= 24;
    const badgeFontSize = 9;
    const badgeTracking = badgeFontSize * 0.06;
    const badgeTextWidth = measureTrackedTextWidth(
      archiveLabel,
      fonts.extraBold,
      badgeFontSize,
      badgeTracking,
    );
    const bannerWidth = badgeTextWidth + 20;
    const bannerHeight = 18;
    const bannerX = CARD_MARGIN_X + (cardWidth - bannerWidth) / 2;
    drawRoundedRect(page, {
      x: bannerX,
      y: cursorY - 5.5,
      width: bannerWidth,
      height: bannerHeight,
      radius: 5,
      color: PDF_COLORS.white,
      borderColor: PDF_COLORS.pureBlack,
      borderWidth: 1.4,
    });
    drawCenteredTrackedText(page, {
      text: archiveLabel,
      centerAreaX: bannerX,
      centerAreaWidth: bannerWidth,
      y: cursorY + 0.5,
      size: badgeFontSize,
      font: fonts.extraBold,
      color: PDF_COLORS.pureBlack,
      letterSpacing: badgeTracking,
    });
  }

  // Details table (35% label / 5% separator / 60% value)
  cursorY -= 20;
  for (const row of wrappedRows) {
    drawTrackedText(page, {
      text: row.label,
      x: innerLeftX,
      y: cursorY,
      size: 10.5,
      font: fonts.medium,
      color: PDF_COLORS.labelSlate,
    });
    drawTrackedText(page, {
      text: ":",
      x: colonX,
      y: cursorY,
      size: 10.5,
      font: fonts.medium,
      color: PDF_COLORS.labelSlate,
    });

    // Align top of larger highlighted value ("Nilai") with label to match HTML `vertical-align: top`
    let lineY = row.highlight ? cursorY - 2 : cursorY;
    for (let i = 0; i < row.lines.length; i += 1) {
      const line = row.lines[i] ?? "";
      drawTrackedText(page, {
        text: line,
        x: valueX,
        y: lineY,
        size: row.size,
        font: fonts.bold,
        color: row.highlight ? PDF_COLORS.brandBlue : PDF_COLORS.darkSlate,
      });
      if (i < row.lines.length - 1) {
        lineY -= 13;
      }
    }
    cursorY = lineY - row.step;
  }

  // QR Container: rounded dashed panel directly below table
  const redirectUrl = `${baseUrl}/api/v1/documents/vouchers/${voucher.id}/redeem?t=${voucher.qrToken}`;
  const qrBuffer = await QRCode.toBuffer(redirectUrl, {
    type: "png",
    margin: 1,
    width: 220,
  });
  const qrImage = await pdfDoc.embedPng(qrBuffer);

  const qrBoxX = CARD_MARGIN_X + (cardWidth - qrBoxSize) / 2;
  const qrBoxTopY = cursorY + 8;
  const qrBoxY = qrBoxTopY - qrBoxSize;

  drawRoundedRect(page, {
    x: qrBoxX,
    y: qrBoxY,
    width: qrBoxSize,
    height: qrBoxSize,
    radius: 5,
    color: PDF_COLORS.panelBg,
    borderColor: PDF_COLORS.qrBorderSlate,
    borderWidth: 1,
    borderDashArray: [4, 3],
  });
  page.drawImage(qrImage, {
    x: qrBoxX + QR_PADDING,
    y: qrBoxY + QR_PADDING,
    width: qrSize,
    height: qrSize,
  });

  // Manual Voucher Code (BE-CR-17) in clean sans-monospace matching `ui-monospace`
  const voucherCode = formatManualVoucherCode(voucher.id);
  const codeY = qrBoxY - 15;
  drawCenteredTrackedText(page, {
    text: `Kode Voucher: ${voucherCode}`,
    centerAreaX: CARD_MARGIN_X,
    centerAreaWidth: cardWidth,
    y: codeY,
    size: 10.5,
    font: fonts.monoBold,
    color: PDF_COLORS.darkSlate,
    letterSpacing: 10.5 * 0.08,
  });

  // Instructions
  const instr1Y = codeY - 16;
  drawCenteredTrackedText(page, {
    text: 'SCAN DAN KLIK "OK" UNTUK MENGGUNAKAN',
    centerAreaX: CARD_MARGIN_X,
    centerAreaWidth: cardWidth,
    y: instr1Y,
    size: 7.5,
    font: fonts.bold,
    color: PDF_COLORS.labelSlate,
    letterSpacing: 7.5 * 0.025,
  });

  const instr2Y = instr1Y - 11.5;
  drawCenteredTrackedText(page, {
    text: "UANG DIBERIKAN SAAT KETERANGAN BERHASIL MUNCUL",
    centerAreaX: CARD_MARGIN_X,
    centerAreaWidth: cardWidth,
    y: instr2Y,
    size: 7.5,
    font: fonts.semiBold,
    color: PDF_COLORS.mutedSlate,
    letterSpacing: 7.5 * 0.025,
  });

  // Footer warning
  drawCenteredTrackedText(page, {
    text: "JANGAN SAMPAI HILANG",
    centerAreaX: CARD_MARGIN_X,
    centerAreaWidth: cardWidth,
    y: instr2Y - 19,
    size: 11,
    font: fonts.extraBold,
    color: PDF_COLORS.brandBlue,
    letterSpacing: 11 * 0.05,
  });
}
