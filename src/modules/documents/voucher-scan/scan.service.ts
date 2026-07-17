import { verifyQrToken } from "@/lib/qr";
import { NotFoundError } from "@/lib/errors";
import { findVoucherScanDetails } from "../documents.repository";

export type VoucherScanServiceResult = {
  voucher_id: string;
  type: "primary" | "additional";
  status: "active" | "redeemed";
  driver_name: string;
  vehicle_plate_number: string;
  origin_location_name: string;
  destination_location_name: string;
  printed_at: string;
  amount: number;
};

export async function voucherScanService(token: string): Promise<VoucherScanServiceResult> {
  // 1. Verify QR token cryptographically
  const qrPayload = await verifyQrToken(token);
  if (!qrPayload) {
    throw new NotFoundError("VOUCHER UANG JALAN TIDAK DITEMUKAN");
  }

  // 2. Fetch voucher details by id
  const details = await findVoucherScanDetails(undefined, qrPayload.voucherId);
  if (!details) {
    throw new NotFoundError("VOUCHER UANG JALAN TIDAK DITEMUKAN");
  }

  // 3. Check for token mismatch or invalidated status
  if (details.status === "invalidated") {
    throw new NotFoundError("VOUCHER UANG JALAN TIDAK DITEMUKAN");
  }
  if (token !== details.qrToken) {
    throw new NotFoundError("VOUCHER UANG JALAN TIDAK DITEMUKAN");
  }

  // 4. Return formatted data
  return {
    voucher_id: details.id,
    type: details.type,
    status: details.status,
    driver_name: details.driverName,
    vehicle_plate_number: details.vehiclePlate,
    origin_location_name: details.originLocationName,
    destination_location_name: details.destinationLocationName,
    printed_at: details.printedAt.toISOString(),
    amount: parseFloat(details.amount),
  };
}
