import { getWorkOrderPrintDetail, findLatestVoucherForPrint } from "../documents.repository";
import { NotFoundError } from "@/lib/errors";
import { escapeHtml } from "@/lib/html";
import { redis } from "@/lib/redis";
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
 * Format number to Indonesian Rupiah currency style (Rp. X,XXX.-)
 */
function formatRupiahVoucher(amount: number): string {
  return `Rp. ${amount.toLocaleString("en-US")}.-`;
}

/**
 * Generates the A5 Portrait print-ready HTML for an SPK, and appends primary voucher in A5 Landscape if applicable.
 * Meets AC-26.01, AC-26.02, and AC-26.03.
 */
export async function workOrderPrintService(
  workOrderId: string,
  baseUrl: string,
  printedBy?: { name: string; username: string },
): Promise<string> {
  const detail = await getWorkOrderPrintDetail(workOrderId);
  if (!detail) {
    throw new NotFoundError("Surat Perintah Kerja tidak ditemukan");
  }

  const formattedOrderDate = formatDateDDMMYYYY(detail.orderDate);
  const formattedOrderType =
    detail.orderType === "trucking_material" ? "Trucking & Material" : "Trucking Only";
  const formattedVehicleType = detail.vehicleType === "internal" ? "Internal" : "Eksternal";

  const customerLabel = `${detail.customer.name} - ${detail.customer.inisial}`;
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

  // Render Page 3 (Voucher Uang Jalan) dynamically if travel allowance is enabled, exists, and not yet printed (reprinted)
  let voucherHtml = "";
  if (detail.hasTravelAllowance) {
    let isSet = 0;
    try {
      isSet = await redis.setnx(`work-order:printed:${workOrderId}`, "1");
    } catch {
      // Redis unavailable: fail-safe by allowing print (treat as first print)
      // TODO(CLEANUP): Clean up "work-order:printed:${workOrderId}" key when a work order is deleted or travel allowance is removed.
      isSet = 1;
    }

    if (isSet === 1) {
      const latestVoucher = await findLatestVoucherForPrint(workOrderId, "primary");
      if (latestVoucher) {
        const safeDriverName = escapeHtml(driverName);
        const safeVehiclePlate = escapeHtml(vehiclePlate);
        const safeDestinationName = escapeHtml(detail.destinationLocation.name);
        const formattedAmount = formatRupiahVoucher(Number(latestVoucher.amount));
        const redirectUrl = `${baseUrl}/api/v1/documents/vouchers/${latestVoucher.id}/redeem?t=${latestVoucher.qrToken}`;
        const printDateStr = formatDateDDMMYYYY(latestVoucher.issuedAt.toISOString());

        const qrSvg = await QRCode.toString(redirectUrl, {
          type: "svg",
          margin: 1,
          width: 130,
        });

        voucherHtml = `
          <div class="voucher-page">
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
                <tr>
                  <td class="label">Tanggal Cetak</td>
                  <td class="separator">:</td>
                  <td class="value">${printDateStr}</td>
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
  }

  const ot = detail.orderType === "trucking_material" ? "TM" : "TO";
  const vt = detail.vehicleType === "internal" ? "INT" : "EXT";
  const spkNumber = detail.displayNumber || `${ot}.${vt}.${detail.workOrderNumber}`;
  const printedByInfo = printedBy ? `${printedBy.name} (${printedBy.username})` : "-";

  const renderCopy = (copyTitle: string) => {
    return `
      <div class="spk-copy">
        <div class="copy-badge">${copyTitle}</div>
        
        <!-- Header -->
        <div class="header">
          <div class="company-info">
            <h1>PT BANGUN DJAJA SENTOSA</h1>
            <p>Logistics &amp; Transportation Services</p>
          </div>
          <div class="doc-title">
            <h2>SURAT PERINTAH KERJA</h2>
            <p>No. SPK: ${spkNumber}</p>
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
              <tr><td class="label">Pelanggan</td><td class="value">${escapeHtml(customerLabel)}</td></tr>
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
            </table>
          </div>
        </div>

        <!-- Travel Allowance Section -->
        <div class="section-title" style="margin-top: 10px;">Rincian Uang Jalan</div>
        <div class="travel-allowance-panel">
          <table class="detail-table" style="width: 100%;">
            <tr>
              <td class="label" style="width: 50%; font-weight: 700; color: #0f172a;">Total Uang Jalan</td>
              <td class="value" style="text-align: right; width: 50%; font-size: 14px; font-weight: 700; color: #c21a1a;">
                ${formatRupiahVoucher(totalTravelAllowance)}
              </td>
            </tr>
          </table>
        </div>

        <!-- Printed By Info -->
        <div class="printed-by-info">
          Dicetak oleh: ${printedByInfo}
        </div>
      </div>
    `;
  };

  return `<!DOCTYPE html>
<html lang="id">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Cetak SPK - ${spkNumber}</title>
    <style>
      body { font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; margin: 0; padding: 0; background-color: #f1f5f9; color: #1e293b; }
      .spk-copy { box-sizing: border-box; width: 100%; max-width: 600px; margin: 20px auto; padding: 30px; background-color: #ffffff; border-radius: 8px; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1); position: relative; }
      .copy-badge { display: inline-block; background-color: #f1f5f9; border: 1px solid #cbd5e1; color: #475569; font-size: 10px; font-weight: 700; padding: 4px 8px; border-radius: 4px; text-transform: uppercase; margin-bottom: 12px; }
      .header { border-bottom: 2px solid #c21a1a; padding-bottom: 12px; margin-bottom: 16px; display: flex; justify-content: space-between; align-items: center; }
      .company-info h1 { font-size: 18px; font-weight: 800; letter-spacing: 0.025em; margin: 0; color: #0f172a; }
      .company-info p { font-size: 10px; color: #64748b; margin: 2px 0 0 0; text-transform: uppercase; letter-spacing: 0.05em; }
      .doc-title { text-align: right; }
      .doc-title h2 { font-size: 14px; font-weight: 700; margin: 0; color: #c21a1a; letter-spacing: 0.025em; }
      .doc-title p { font-size: 12px; font-weight: 600; font-family: ui-monospace, monospace; margin: 2px 0 0 0; color: #0f172a; }
      .grid-container { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 16px; }
      .section-title { font-size: 10px; font-weight: 700; color: #c21a1a; text-transform: uppercase; letter-spacing: 0.05em; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; margin-bottom: 8px; }
      .detail-table { width: 100%; border-collapse: collapse; }
      .detail-table td { padding: 4px 0; font-size: 12px; vertical-align: top; }
      .detail-table td.label { color: #64748b; width: 45%; }
      .detail-table td.value { color: #0f172a; font-weight: 600; }
      .travel-allowance-panel { background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 12px; margin-bottom: 16px; }
      .printed-by-info { margin-top: 20px; font-size: 10px; color: #64748b; text-align: left; font-style: italic; }
      .page-break { display: block; height: 1px; border: 0; border-top: 1px dashed #cbd5e1; margin: 40px 0; }
      
      /* Voucher Card Styles */
      .voucher-page { display: flex; justify-content: center; align-items: center; margin: 10px 0; }
      .voucher-card { box-sizing: border-box; width: 100%; max-width: 440px; background-color: #ffffff; border: 2px solid #cbd5e1; border-radius: 10px; padding: 14px; box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.05), 0 4px 6px -4px rgba(0, 0, 0, 0.05); text-align: center; }
      .voucher-title { font-size: 16px; font-weight: 800; color: #c21a1a; margin: 0 0 10px 0; letter-spacing: 0.05em; border-bottom: 2px dashed #e2e8f0; padding-bottom: 6px; }
      .details-table { width: 100%; margin-bottom: 8px; border-collapse: collapse; }
      .details-table td { padding: 3px 0; font-size: 12px; vertical-align: top; }
      .details-table td.label { color: #64748b; text-align: left; width: 35%; font-weight: 500; }
      .details-table td.separator { color: #64748b; text-align: center; width: 5%; }
      .details-table td.value { color: #0f172a; text-align: left; font-weight: 700; width: 60%; }
      .qr-container { display: inline-block; padding: 6px; border: 1px dashed #cbd5e1; border-radius: 6px; background-color: #f8fafc; margin: 8px 0; }
      .qr-container svg { display: block; }
      .instruction-text { font-size: 8.5px; font-weight: 700; color: #475569; text-transform: uppercase; margin: 1px 0; letter-spacing: 0.025em; line-height: 1.3; }
      .warning-text { font-size: 12px; font-weight: 800; color: #c21a1a; text-transform: uppercase; margin-top: 10px; letter-spacing: 0.05em; }

      @media print {
        @page {
          size: A5 portrait;
          margin: 10mm;
        }
        body { background-color: #ffffff; color: #000000; padding: 0; margin: 0; }
        .spk-copy { margin: 0; padding: 0; border-radius: 0; box-shadow: none; max-width: 100%; border: none; }
        .copy-badge { border: 1px solid #000000; background-color: #ffffff; color: #000000; }
        .page-break { page-break-after: always; break-after: page; margin: 0; height: 0; display: block; border: none; }
        
        .voucher-page {
          page-break-before: always;
          break-before: page;
          page: landscape-page;
          margin: 0;
          padding: 0;
          display: flex;
          justify-content: center;
        }
        @page landscape-page {
          size: A5 landscape;
          margin: 10mm;
        }
        .voucher-card { border: 2px solid #000000; box-shadow: none; margin: 0 auto; max-width: 100%; page-break-inside: avoid; }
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
