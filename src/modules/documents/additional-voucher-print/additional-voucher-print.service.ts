import {
  findAdditionalVoucherForPrint,
  findLatestVoucherForPrint,
  findWorkOrderPrintDetails,
} from "../documents.repository";
import { NotFoundError } from "@/lib/errors";
import { escapeHtml } from "@/lib/html";
import { formatManualVoucherCode } from "@/lib/voucher-number";
import QRCode from "qrcode";

/**
 * Format Date to DD-MM-YYYY format
 */
function formatDateDDMMYYYY(dateString: string): string {
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return dateString;
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  return `${day}-${month}-${year}`;
}

/**
 * Generates premium, print-ready A5 Landscape HTML for an additional voucher with inline SVG QR.
 * Meets AC-12.01, AC-12.02, and AC-26.01.
 */
export async function additionalVoucherPrintService(
  voucherId: string,
  baseUrl: string,
): Promise<string> {
  // 1. Fetch the requested voucher row using the repository layer
  const voucherRow = await findAdditionalVoucherForPrint(voucherId);
  if (!voucherRow) {
    throw new NotFoundError("Voucher tidak ditemukan");
  }

  // 2. Fetch the latest issued voucher row (reprint history resolution)
  const latestVoucher = await findLatestVoucherForPrint(voucherRow.workOrderId, voucherRow.type);
  const activeVoucher = latestVoucher ?? voucherRow;

  // 3. Fetch joined work order relations
  const wo = await findWorkOrderPrintDetails(voucherRow.workOrderId);
  if (!wo) {
    throw new NotFoundError("Surat Perintah Kerja tidak ditemukan");
  }

  // 4. Escape DB-sourced strings before interpolating into raw HTML
  const safeDriverName = escapeHtml(wo.driverName);
  const safeVehiclePlate = escapeHtml(wo.vehiclePlate);
  const safeDestinationName = escapeHtml(wo.destinationName);
  const voucherCode = escapeHtml(formatManualVoucherCode(activeVoucher.id));

  // 5. Format currency (Rp. X,XXX.-) with comma separators, and redirect URL
  const formattedAmount = `Rp. ${Number(activeVoucher.amount).toLocaleString("en-US")}.-`;
  const redirectUrl = `${baseUrl}/api/v1/documents/vouchers/${activeVoucher.id}/redeem?t=${activeVoucher.qrToken}`;
  const printDateStr = formatDateDDMMYYYY(activeVoucher.issuedAt.toISOString());

  // 6. Generate QR Code SVG string inline
  const qrSvg = await QRCode.toString(redirectUrl, {
    type: "svg",
    margin: 1,
    width: 130,
  });

  // 7. Return premium HTML print layout
  return `<!DOCTYPE html>
<html lang="id">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Cetak Voucher Uang Jalan Tambahan - ${safeDriverName}</title>
    <style>
      body {
        font-family: ui-sans-serif, system-ui, -apple-system, sans-serif;
        margin: 0;
        padding: 0;
        background-color: #f1f5f9;
        color: #1e293b;
        display: flex;
        justify-content: center;
        align-items: center;
        min-height: 100vh;
      }
      .voucher-card {
        box-sizing: border-box;
        width: 100%;
        max-width: 440px;
        background-color: #ffffff;
        border: 2px solid #cbd5e1;
        border-radius: 10px;
        padding: 14px;
        box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.05), 0 4px 6px -4px rgba(0, 0, 0, 0.05);
        text-align: center;
      }
      .voucher-title {
        font-size: 16px;
        font-weight: 800;
        color: #1a4bd6;
        margin: 0 0 10px 0;
        letter-spacing: 0.05em;
        border-bottom: 2px dashed #e2e8f0;
        padding-bottom: 6px;
      }
      .details-table {
        width: 100%;
        margin-bottom: 8px;
        border-collapse: collapse;
      }
      .details-table td {
        padding: 3px 0;
        font-size: 12px;
        vertical-align: top;
      }
      .details-table td.label {
        color: #64748b;
        text-align: left;
        width: 35%;
        font-weight: 500;
      }
      .details-table td.separator {
        color: #64748b;
        text-align: center;
        width: 5%;
      }
      .details-table td.value {
        color: #0f172a;
        text-align: left;
        font-weight: 700;
        width: 60%;
      }
      .qr-container {
        display: inline-block;
        padding: 6px;
        border: 1px dashed #cbd5e1;
        border-radius: 6px;
        background-color: #f8fafc;
        margin: 8px 0 4px 0;
      }
      .qr-container svg {
        display: block;
      }
      .voucher-code {
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-size: 11px;
        font-weight: 700;
        color: #0f172a;
        letter-spacing: 0.08em;
        margin: 2px 0 6px 0;
      }
      .instruction-text {
        font-size: 8.5px;
        font-weight: 700;
        color: #475569;
        text-transform: uppercase;
        margin: 1px 0;
        letter-spacing: 0.025em;
        line-height: 1.3;
      }
      .warning-text {
        font-size: 12px;
        font-weight: 800;
        color: #1a4bd6;
        text-transform: uppercase;
        margin-top: 10px;
        letter-spacing: 0.05em;
      }
      @media print {
        @page {
          size: A5 landscape;
          margin: 5mm;
        }
        body {
          background-color: #ffffff;
          min-height: auto;
          display: block;
          margin: 0;
          padding: 0;
        }
        .voucher-card {
          border: 2px solid #000000;
          box-shadow: none;
          margin: 0 auto;
          max-width: 100%;
          page-break-inside: avoid;
        }
      }
    </style>
  </head>
  <body>
    <div class="voucher-card">
      <div class="voucher-title">VOUCHER UANG JALAN TAMBAHAN</div>
      
      <table class="details-table">
        <tr>
          <td class="label">Nama Sopir</td>
          <td class="separator">:</td>
          <td class="value">${safeDriverName}</td>
        </tr>
        <tr>
          <td class="label">No. Kend.</td>
          <td class="separator">:</td>
          <td class="value">${safeVehiclePlate}</td>
        </tr>
        <tr>
          <td class="label">Tujuan</td>
          <td class="separator">:</td>
          <td class="value">${safeDestinationName}</td>
        </tr>
        <tr>
          <td class="label">Nilai</td>
          <td class="separator">:</td>
          <td class="value" style="color: #1a4bd6; font-size: 16px;">${formattedAmount}</td>
        </tr>
        <tr>
          <td class="label">Tanggal Cetak</td>
          <td class="separator">:</td>
          <td class="value">${printDateStr}</td>
        </tr>
      </table>

      <div class="qr-container">
        ${qrSvg}
      </div>
      <div class="voucher-code">Kode Voucher: ${voucherCode}</div>

      <div style="margin-top: 8px;">
        <div class="instruction-text">SCAN DAN KLIK "OK" UNTUK MENGGUNAKAN</div>
        <div class="instruction-text" style="color: #64748b; font-weight: 600;">UANG DIBERIKAN SAAT KETERANGAN BERHASIL MUNCUL</div>
      </div>

      <div class="warning-text">JANGAN SAMPAI HILANG</div>
    </div>
  </body>
</html>`;
}
