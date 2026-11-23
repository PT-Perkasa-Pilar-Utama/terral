import { verifyQrToken } from "@/lib/qr";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { enforceRateLimit } from "@/lib/rate-limit";
import {
  isManualVoucherCode,
  MANUAL_VOUCHER_RATE_LIMIT_MAX,
  MANUAL_VOUCHER_RATE_LIMIT_WINDOW_SECONDS,
} from "@/lib/voucher-number";
import type { VoucherScanDetails } from "../documents.repository";
import { findActiveVouchersByCodePrefix, findVoucherScanDetails } from "../documents.repository";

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

function formatScanResult(
  details: VoucherScanDetails & { status: "active" | "redeemed" },
): VoucherScanServiceResult {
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

export async function voucherScanService(
  token: string,
  actorId?: string,
): Promise<VoucherScanServiceResult> {
  // 1. Branch before QR verify when an 8-character manual voucher code is supplied
  if (isManualVoucherCode(token)) {
    await enforceRateLimit({
      key: `rate-limit:voucher-manual-lookup:${actorId ?? "anonymous"}`,
      maxRequests: MANUAL_VOUCHER_RATE_LIMIT_MAX,
      windowSeconds: MANUAL_VOUCHER_RATE_LIMIT_WINDOW_SECONDS,
      message: `Terlalu banyak percobaan pencarian kode voucher. Maksimal ${MANUAL_VOUCHER_RATE_LIMIT_MAX} kali per menit.`,
    });

    const matches = await findActiveVouchersByCodePrefix(undefined, token);
    if (matches.length === 0) {
      throw new NotFoundError("VOUCHER UANG JALAN TIDAK DITEMUKAN");
    }
    if (matches.length > 1) {
      throw new ConflictError(
        "VOUCHER_CODE_AMBIGUOUS",
        "Kode voucher cocok dengan lebih dari satu voucher aktif, silakan scan QR",
      );
    }

    const details = matches[0];
    if (!details || details.status === "invalidated") {
      throw new NotFoundError("VOUCHER UANG JALAN TIDAK DITEMUKAN");
    }

    return formatScanResult({ ...details, status: details.status });
  }

  // 2. Verify QR token cryptographically
  const qrPayload = await verifyQrToken(token);
  if (!qrPayload) {
    throw new NotFoundError("VOUCHER UANG JALAN TIDAK DITEMUKAN");
  }

  // 3. Fetch voucher details by id
  const details = await findVoucherScanDetails(undefined, qrPayload.voucherId);
  if (!details) {
    throw new NotFoundError("VOUCHER UANG JALAN TIDAK DITEMUKAN");
  }

  // 4. Check for token mismatch or invalidated status
  if (details.status === "invalidated") {
    throw new NotFoundError("VOUCHER UANG JALAN TIDAK DITEMUKAN");
  }
  if (token !== details.qrToken) {
    throw new NotFoundError("VOUCHER UANG JALAN TIDAK DITEMUKAN");
  }

  return formatScanResult({ ...details, status: details.status });
}
