import { db } from "@/db/client";
import { vouchers, workOrders, drivers, vehicles, locations } from "@/db/schema";
import { eq, and, desc } from "drizzle-orm";
import { NotFoundError } from "@/lib/errors";
import QRCode from "qrcode";

/**
 * Generates premium, print-ready HTML for a voucher with inline SVG QR.
 * Meets AC-04.02 and AC-04.03.
 */
export async function voucherPrintService(voucherId: string, baseUrl: string): Promise<string> {
  // 1. Fetch the requested voucher row to get workOrderId and type
  const [voucherRow] = await db
    .select({
      id: vouchers.id,
      workOrderId: vouchers.workOrderId,
      type: vouchers.type,
      amount: vouchers.amount,
      qrToken: vouchers.qrToken,
      status: vouchers.status,
    })
    .from(vouchers)
    .where(eq(vouchers.id, voucherId))
    .limit(1);

  if (!voucherRow) {
    throw new NotFoundError("Voucher tidak ditemukan");
  }

  // 2. Fetch the latest issued voucher row for the same (workOrderId, type)
  // regardless of status, ordered by reprintCount DESC and issuedAt DESC.
  // This satisfies the reprint history requirements.
  const [latestVoucher] = await db
    .select({
      id: vouchers.id,
      amount: vouchers.amount,
      qrToken: vouchers.qrToken,
      status: vouchers.status,
    })
    .from(vouchers)
    .where(
      and(eq(vouchers.workOrderId, voucherRow.workOrderId), eq(vouchers.type, voucherRow.type)),
    )
    .orderBy(desc(vouchers.reprintCount), desc(vouchers.issuedAt))
    .limit(1);

  const activeVoucher = latestVoucher || voucherRow;

  // 3. Fetch work order details along with joined relations (driver, vehicle, locations)
  const [wo] = await db
    .select({
      driverName: drivers.name,
      vehiclePlate: vehicles.plateNumber,
      destinationName: locations.name,
    })
    .from(workOrders)
    .innerJoin(drivers, eq(workOrders.driverId, drivers.id))
    .innerJoin(vehicles, eq(workOrders.vehicleId, vehicles.id))
    .innerJoin(locations, eq(workOrders.destinationLocationId, locations.id))
    .where(eq(workOrders.id, voucherRow.workOrderId))
    .limit(1);

  if (!wo) {
    throw new NotFoundError("Surat Perintah Kerja tidak ditemukan");
  }

  // 4. Format currency (Rp. X.XXX.-) and redirect URL
  const formattedAmount = `Rp. ${Number(activeVoucher.amount).toLocaleString("id-ID")}.-`;
  const redirectUrl = `${baseUrl}/api/v1/documents/vouchers/${activeVoucher.id}/redeem?t=${activeVoucher.qrToken}`;

  // 5. Generate QR Code SVG string inline
  const qrSvg = await QRCode.toString(redirectUrl, {
    type: "svg",
    margin: 1,
    width: 200,
  });

  // 6. Return premium HTML print layout
  return `<!DOCTYPE html>
<html lang="id">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Cetak Voucher Uang Jalan - ${wo.driverName}</title>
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
        max-width: 480px;
        background-color: #ffffff;
        border: 2px solid #cbd5e1;
        border-radius: 12px;
        padding: 32px;
        box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.05), 0 4px 6px -4px rgba(0, 0, 0, 0.05);
        text-align: center;
      }
      .voucher-title {
        font-size: 20px;
        font-weight: 800;
        color: #c21a1a;
        margin: 0 0 24px 0;
        letter-spacing: 0.05em;
        border-bottom: 2px dashed #e2e8f0;
        padding-bottom: 12px;
      }
      .details-table {
        width: 100%;
        margin-bottom: 24px;
        border-collapse: collapse;
      }
      .details-table td {
        padding: 6px 0;
        font-size: 14px;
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
        display: flex;
        justify-content: center;
        align-items: center;
        margin: 24px 0;
        padding: 12px;
        border: 1px dashed #cbd5e1;
        border-radius: 8px;
        background-color: #f8fafc;
        display: inline-block;
      }
      .qr-container svg {
        display: block;
      }
      .instruction-text {
        font-size: 10px;
        font-weight: 700;
        color: #475569;
        text-transform: uppercase;
        margin: 4px 0;
        letter-spacing: 0.025em;
        line-height: 1.4;
      }
      .warning-text {
        font-size: 16px;
        font-weight: 800;
        color: #c21a1a;
        text-transform: uppercase;
        margin-top: 24px;
        letter-spacing: 0.05em;
      }
      @media print {
        body {
          background-color: #ffffff;
          min-height: auto;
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
      <div class="voucher-title">VOUCHER UANG JALAN</div>
      
      <table class="details-table">
        <tr>
          <td class="label">Nama Sopir</td>
          <td class="separator">:</td>
          <td class="value">${wo.driverName}</td>
        </tr>
        <tr>
          <td class="label">No. Kend.</td>
          <td class="separator">:</td>
          <td class="value">${wo.vehiclePlate}</td>
        </tr>
        <tr>
          <td class="label">Tujuan</td>
          <td class="separator">:</td>
          <td class="value">${wo.destinationName}</td>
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
  </body>
</html>`;
}
