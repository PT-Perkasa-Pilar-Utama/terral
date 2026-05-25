import { getWorkOrderPrintDetail, findLatestVoucherForPrint } from "../documents.repository";
import { NotFoundError } from "@/lib/errors";
import { escapeHtml } from "@/lib/html";
import QRCode from "qrcode";

/**
 * Format Date to Indonesian style (e.g. 10 Januari 2026)
 */
function formatIndonesianDate(dateString: string): string {
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return dateString;

  const months = [
    "Januari",
    "Februari",
    "Maret",
    "April",
    "Mei",
    "Juni",
    "Juli",
    "Agustus",
    "September",
    "Oktober",
    "November",
    "Desember",
  ];
  return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
}

/**
 * Format number to Indonesian Rupiah currency style
 */
function formatRupiah(amount: number): string {
  return `Rp ${amount.toLocaleString("id-ID")}`;
}

/**
 * Generates the premium, print-ready two-copy HTML for an SPK, and appends primary voucher as Page 3 if applicable.
 * Meets AC-04.01, AC-04.02, and AC-04.04.
 */
export async function workOrderPrintService(workOrderId: string, baseUrl: string): Promise<string> {
  // F1: Load the requested SPK through the documents repository layer.
  const detail = await getWorkOrderPrintDetail(workOrderId);
  if (!detail) {
    throw new NotFoundError("Surat Perintah Kerja tidak ditemukan");
  }

  const formattedOrderDate = formatIndonesianDate(detail.orderDate);
  const formattedOrderType =
    detail.orderType === "trucking_material" ? "Trucking & Material" : "Trucking Only";
  const formattedVehicleType = detail.vehicleType === "internal" ? "Internal" : "Eksternal";

  const customerName = detail.customer.name;
  const customerCode = detail.customer.code;
  const driverName = detail.driver.name;
  const vehiclePlate = detail.vehicle.plateNumber;

  const travelAllowance = detail.hasTravelAllowance
    ? Math.round(parseFloat(detail.travelAllowanceAmount))
    : 0;

  const additionalTravelAllowance =
    detail.additionalVoucher?.amount !== null && detail.additionalVoucher?.amount !== undefined
      ? Math.round(parseFloat(detail.additionalVoucher.amount))
      : 0;

  const totalTravelAllowance = travelAllowance + additionalTravelAllowance;

  // Render Page 3 (Voucher Uang Jalan) dynamically if travel allowance is enabled and exists
  let voucherHtml = "";
  if (detail.hasTravelAllowance) {
    const latestVoucher = await findLatestVoucherForPrint(workOrderId, "primary");
    if (latestVoucher) {
      const safeDriverName = escapeHtml(driverName);
      const safeVehiclePlate = escapeHtml(vehiclePlate);
      const safeDestinationName = escapeHtml(detail.destinationLocation.name);
      const formattedAmount = `Rp. ${Number(latestVoucher.amount).toLocaleString("id-ID")}.-`;
      const redirectUrl = `${baseUrl}/api/v1/documents/vouchers/${latestVoucher.id}/redeem?t=${latestVoucher.qrToken}`;

      const qrSvg = await QRCode.toString(redirectUrl, {
        type: "svg",
        margin: 1,
        width: 200,
      });

      voucherHtml = `
        <hr class="page-break" />
        <div class="voucher-container">
          <div class="voucher-card">
            <div class="voucher-title">VOUCHER UANG JALAN</div>
            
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
                <td class="value" style="color: #c21a1a; font-size: 16px;">${formattedAmount}</td>
              </tr>
            </table>

            <div class="qr-container">
              ${qrSvg}
            </div>

            <div style="margin-top: 8px;">
              <div class="instruction-text">SCAN DAN KLIK "OK" UNTUK MENGGUNAKAN</div>
              <div class="instruction-text" style="color: #64748b; font-weight: 600;">UANG DIBERIKAN SAAT KETERANGAN BERHASIL MUNCUL</div>
            </div>

            <div class="warning-text">JANGAN SAMPAI HILANG</div>
          </div>
        </div>
      `;
    }
  }

  const renderCopy = (copyTitle: string) => {
    return `
      <div class="spk-copy">
        <div class="copy-badge">${copyTitle}</div>

        <!-- Header -->
        <div class="header">
          <div class="company-info">
            <h1>PT BANGUN DJAYA SENTOSA</h1>
            <p>Logistics &amp; Transportation Services</p>
          </div>
          <div class="doc-title">
            <h2>SURAT PERINTAH KERJA</h2>
            <p>No. SPK: ${detail.workOrderNumber}</p>
          </div>
        </div>

        <!-- Details Grid -->
        <div class="grid-container">
          <!-- Left Column: Order Info -->
          <div>
            <div class="section-title">Informasi Order &amp; Rute</div>
            <table class="detail-table">
              <tr><td class="label">Tanggal Order</td><td class="value">${formattedOrderDate}</td></tr>
              <tr><td class="label">Jenis Order</td><td class="value">${formattedOrderType}</td></tr>
              <tr><td class="label">Pelanggan</td><td class="value">${customerName} (${customerCode})</td></tr>
              <tr><td class="label">Material</td><td class="value">${detail.material?.name ?? "-"}</td></tr>
              <tr><td class="label">Lokasi Asal</td><td class="value">${detail.originLocation.name}</td></tr>
              <tr><td class="label">Lokasi Tujuan</td><td class="value">${detail.destinationLocation.name}</td></tr>
            </table>
          </div>

          <!-- Right Column: Vehicle & Documents -->
          <div>
            <div class="section-title">Kendaraan, Driver &amp; Dokumen</div>
            <table class="detail-table">
              <tr><td class="label">Jenis Kendaraan</td><td class="value">${formattedVehicleType}</td></tr>
              <tr><td class="label">Nopol Kendaraan</td><td class="value">${vehiclePlate}</td></tr>
              <tr><td class="label">Nama Sopir</td><td class="value">${driverName}</td></tr>
              <tr><td class="label">No. Surat Jalan</td><td class="value">${detail.deliveryNoteNumber}</td></tr>
              <tr><td class="label">Nomor DO</td><td class="value">${detail.deliveryOrderNumber ?? "-"}</td></tr>
              <tr><td class="label">Status SPK</td><td class="value" style="text-transform: uppercase;">${detail.status}</td></tr>
            </table>
          </div>
        </div>

        <!-- Travel Allowance Section -->
        <div class="section-title" style="margin-top: 10px;">Rincian Uang Jalan Dimuka</div>
        <div class="travel-allowance-panel">
          <table class="detail-table" style="width: 100%;">
            <tr>
              <td class="label" style="width: 50%;">Uang Jalan Dimuka Utama</td>
              <td class="value" style="text-align: right; width: 50%; font-size: 14px;">
                ${detail.hasTravelAllowance ? formatRupiah(travelAllowance) : "Rp 0"}
              </td>
            </tr>
            <tr>
              <td class="label" style="width: 50%;">Penambahan Uang Jalan Dimuka</td>
              <td class="value" style="text-align: right; width: 50%; font-size: 14px; color: #475569;">
                ${additionalTravelAllowance > 0 ? formatRupiah(additionalTravelAllowance) : "Rp 0"}
              </td>
            </tr>
            <tr style="border-top: 1px solid #cbd5e1; padding-top: 8px;">
              <td class="label" style="width: 50%; font-weight: 700; color: #0f172a; padding-top: 8px;">Total Uang Jalan Dimuka</td>
              <td class="value" style="text-align: right; width: 50%; font-size: 16px; font-weight: 700; color: #c21a1a; padding-top: 8px;">
                ${formatRupiah(totalTravelAllowance)}
              </td>
            </tr>
          </table>
        </div>

        <!-- Signatures -->
        <div class="signatures-container">
          <div class="signature-box">
            <div class="signature-title">Dibuat Oleh,</div>
            <div class="signature-line"></div>
            <div class="signature-name">Fieldman Operasional</div>
          </div>
          <div class="signature-box">
            <div class="signature-title">Disetujui Oleh,</div>
            <div class="signature-line"></div>
            <div class="signature-name">Super Admin / Staff</div>
          </div>
          <div class="signature-box">
            <div class="signature-title">Diterima Oleh,</div>
            <div class="signature-line"></div>
            <div class="signature-name">${driverName} (Sopir)</div>
          </div>
        </div>
      </div>
    `;
  };

  return `<!DOCTYPE html>
<html lang="id">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Cetak SPK - ${detail.workOrderNumber}</title>
    <style>
      body { font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; margin: 0; padding: 0; background-color: #f1f5f9; color: #1e293b; }
      .spk-copy { box-sizing: border-box; width: 100%; max-width: 800px; margin: 20px auto; padding: 40px; background-color: #ffffff; border-radius: 8px; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1); position: relative; }
      .copy-badge { display: inline-block; background-color: #f1f5f9; border: 1px solid #cbd5e1; color: #475569; font-size: 10px; font-weight: 700; padding: 4px 8px; border-radius: 4px; text-transform: uppercase; margin-bottom: 20px; }
      .header { border-bottom: 2px solid #c21a1a; padding-bottom: 16px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: center; }
      .company-info h1 { font-size: 20px; font-weight: 800; letter-spacing: 0.025em; margin: 0; color: #0f172a; }
      .company-info p { font-size: 11px; color: #64748b; margin: 4px 0 0 0; text-transform: uppercase; letter-spacing: 0.05em; }
      .doc-title { text-align: right; }
      .doc-title h2 { font-size: 16px; font-weight: 700; margin: 0; color: #c21a1a; letter-spacing: 0.025em; }
      .doc-title p { font-size: 13px; font-weight: 600; font-family: ui-monospace, monospace; margin: 4px 0 0 0; color: #0f172a; }
      .grid-container { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; margin-bottom: 20px; }
      .section-title { font-size: 11px; font-weight: 700; color: #c21a1a; text-transform: uppercase; letter-spacing: 0.05em; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px; margin-bottom: 12px; }
      .detail-table { width: 100%; border-collapse: collapse; }
      .detail-table td { padding: 5px 0; font-size: 13px; vertical-align: top; }
      .detail-table td.label { color: #64748b; width: 40%; }
      .detail-table td.value { color: #0f172a; font-weight: 600; }
      .travel-allowance-panel { background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 16px; margin-bottom: 24px; }
      .signatures-container { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 16px; margin-top: 32px; text-align: center; }
      .signature-box { display: flex; flex-direction: column; justify-content: space-between; height: 110px; }
      .signature-title { font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase; }
      .signature-line { border-bottom: 1px solid #94a3b8; width: 80%; margin: 0 auto; }
      .signature-name { font-size: 12px; font-weight: 600; color: #0f172a; }
      
      /* Voucher Card Styles */
      .voucher-container { display: flex; justify-content: center; align-items: center; margin: 20px 0; }
      .voucher-card { box-sizing: border-box; width: 100%; max-width: 480px; background-color: #ffffff; border: 2px solid #cbd5e1; border-radius: 12px; padding: 32px; box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.05), 0 4px 6px -4px rgba(0, 0, 0, 0.05); text-align: center; }
      .voucher-title { font-size: 20px; font-weight: 800; color: #c21a1a; margin: 0 0 24px 0; letter-spacing: 0.05em; border-bottom: 2px dashed #e2e8f0; padding-bottom: 12px; }
      .details-table { width: 100%; margin-bottom: 24px; border-collapse: collapse; }
      .details-table td { padding: 6px 0; font-size: 14px; vertical-align: top; }
      .details-table td.label { color: #64748b; text-align: left; width: 35%; font-weight: 500; }
      .details-table td.separator { color: #64748b; text-align: center; width: 5%; }
      .details-table td.value { color: #0f172a; text-align: left; font-weight: 700; width: 60%; }
      .qr-container { display: inline-block; padding: 12px; border: 1px dashed #cbd5e1; border-radius: 8px; background-color: #f8fafc; margin: 24px 0; }
      .qr-container svg { display: block; }
      .instruction-text { font-size: 10px; font-weight: 700; color: #475569; text-transform: uppercase; margin: 4px 0; letter-spacing: 0.025em; line-height: 1.4; }
      .warning-text { font-size: 16px; font-weight: 800; color: #c21a1a; text-transform: uppercase; margin-top: 24px; letter-spacing: 0.05em; }

      .page-break { display: block; height: 1px; margin: 20px 0; border: 0; }
      @media print {
        body { background-color: #ffffff; color: #000000; padding: 0; margin: 0; }
        .spk-copy { margin: 0; padding: 20px; border-radius: 0; box-shadow: none; max-width: 100%; }
        .voucher-container { margin: 0; padding: 20px; display: block; }
        .voucher-card { border: 2px solid #000000; box-shadow: none; margin: 0 auto; max-width: 100%; page-break-inside: avoid; }
        .page-break { page-break-after: always; break-after: page; margin: 0; height: 0; display: block; }
      }
    </style>
  </head>
  <body>
    ${renderCopy("SALINAN 1 - ARSIP OPERASIONAL KANTOR")}
    <hr class="page-break" />
    ${renderCopy("SALINAN 2 - ARSIP DRIVER / SOPIR")}
    ${voucherHtml}
  </body>
</html>`;
}
