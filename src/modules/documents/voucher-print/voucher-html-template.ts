import { escapeHtml } from "@/lib/html";

export type VoucherHtmlTemplateParams = {
  title: string;
  driverName: string;
  vehiclePlate: string;
  destinationName: string;
  amount: string | number;
  issuedAt: Date | string;
  qrSvg: string;
  voucherCode: string;
  status: "active" | "invalidated" | "redeemed";
  voucherType: "primary" | "additional";
};

function formatDateDDMMYYYY(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value);
  if (isNaN(date.getTime())) {
    return typeof value === "string" ? value : "";
  }
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  return `${day}-${month}-${year}`;
}

function resolveArchiveBadgeLabel(status: VoucherHtmlTemplateParams["status"]): string | null {
  if (status === "redeemed") {
    return "ARSIP - SUDAH DICAIRKAN";
  }
  if (status === "invalidated") {
    return "ARSIP - TIDAK BERLAKU";
  }
  return null;
}

/**
 * Renders print-ready A5 Landscape HTML for primary and additional vouchers.
 * Preserves QR code and historical metadata; appends a visible archive badge when status !== "active".
 */
export function renderVoucherHtml(params: VoucherHtmlTemplateParams): string {
  const safeTitle = escapeHtml(params.title);
  const safeDriverName = escapeHtml(params.driverName);
  const safeVehiclePlate = escapeHtml(params.vehiclePlate);
  const safeDestinationName = escapeHtml(params.destinationName);
  const safeVoucherCode = escapeHtml(params.voucherCode);
  const formattedAmount = `Rp. ${Number(params.amount).toLocaleString("en-US")}.-`;
  const printDateStr = formatDateDDMMYYYY(params.issuedAt);
  const headingText =
    params.voucherType === "additional" ? "VOUCHER UANG JALAN TAMBAHAN" : "VOUCHER UANG JALAN";

  const archiveLabel = resolveArchiveBadgeLabel(params.status);
  const archiveBadgeHtml = archiveLabel
    ? `\n      <div class="archive-badge">${archiveLabel}</div>`
    : "";

  return `<!DOCTYPE html>
<html lang="id">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${safeTitle}</title>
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
      .archive-badge {
        display: inline-block;
        margin: 0 auto 10px auto;
        padding: 4px 10px;
        border: 1.5px dashed #b91c1c;
        border-radius: 6px;
        background-color: #fef2f2;
        color: #991b1b;
        font-size: 11px;
        font-weight: 800;
        letter-spacing: 0.06em;
        text-transform: uppercase;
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
        .archive-badge {
          border: 2px solid #000000;
          background-color: #ffffff;
          color: #000000;
        }
      }
    </style>
  </head>
  <body>
    <div class="voucher-card">
      <div class="voucher-title">${headingText}</div>${archiveBadgeHtml}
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
        ${params.qrSvg}
      </div>
      <div class="voucher-code">Kode Voucher: ${safeVoucherCode}</div>

      <div style="margin-top: 8px;">
        <div class="instruction-text">SCAN DAN KLIK "OK" UNTUK MENGGUNAKAN</div>
        <div class="instruction-text" style="color: #64748b; font-weight: 600;">UANG DIBERIKAN SAAT KETERANGAN BERHASIL MUNCUL</div>
      </div>

      <div class="warning-text">JANGAN SAMPAI HILANG</div>
    </div>
  </body>
</html>`;
}
