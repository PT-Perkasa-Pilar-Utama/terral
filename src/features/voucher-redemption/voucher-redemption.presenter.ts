"use client";

import { useCallback, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { formatDisplayDateIndo, formatCurrency } from "@/lib/utils";
import { voucherRedemptionApi } from "./voucher-redemption.api";
import type { ScanVoucherResponseData } from "./voucher-redemption.api";

export type VoucherRedeemStatus = "active" | "redeemed";

// Hex-only because the backend matches a manual code against the first 8 hex chars of the voucher id.
export const MANUAL_CODE_LENGTH = 8;
const MANUAL_CODE_PATTERN = new RegExp(`^[0-9a-f]{${MANUAL_CODE_LENGTH}}$`, "i");

function sanitizeManualCode(value: string): string {
  return value
    .replace(/[^0-9a-f]/gi, "")
    .slice(0, MANUAL_CODE_LENGTH)
    .toUpperCase();
}

function extractQrToken(rawValue: string): string {
  try {
    const url = new URL(rawValue);
    return url.searchParams.get("t") ?? rawValue;
  } catch {
    return rawValue;
  }
}

export type CameraErrorKind = "permission-denied" | "no-camera" | null;

export type ScannedVoucher = {
  id: string;
  driverName: string;
  vehicleNumber: string;
  destination: string;
  printDate: string;
  totalAmount: string;
  status: VoucherRedeemStatus;
};

function mapScanResponse(data: ScanVoucherResponseData): ScannedVoucher {
  return {
    id: data.voucher_id,
    driverName: data.driver_name,
    vehicleNumber: data.vehicle_plate_number,
    destination: data.destination_location_name,
    printDate: formatDisplayDateIndo(data.printed_at),
    totalAmount: formatCurrency(data.amount),
    status: data.status,
  };
}

export function useVoucherRedemptionPresenter(): {
  scannedVoucher: ScannedVoucher | null;
  isScanning: boolean;
  isRedeeming: boolean;
  cameraError: CameraErrorKind;
  manualCode: string;
  handleManualCodeChange: (value: string) => void;
  handleManualLookup: () => Promise<void>;
  handleScan: (token: string) => Promise<void>;
  handleRedeem: () => Promise<void>;
  resetScanner: () => void;
  handleCameraError: (kind: CameraErrorKind) => void;
  retryCamera: () => void;
} {
  const { toast } = useToast();
  const [scannedVoucher, setScannedVoucher] = useState<ScannedVoucher | null>(null);
  // The QR token from the scan is required again on redeem (?t=<qr_token>),
  // so it has to be held alongside the mapped voucher, not just the id.
  const [qrToken, setQrToken] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [isRedeeming, setIsRedeeming] = useState(false);
  const [cameraError, setCameraError] = useState<CameraErrorKind>(null);
  const [manualCode, setManualCode] = useState("");

  const handleScan = useCallback(
    async (rawValue: string) => {
      if (isScanning || isRedeeming || scannedVoucher) return;

      const token = extractQrToken(rawValue);
      setIsScanning(true);
      try {
        const res = await voucherRedemptionApi.scanVoucher(token);

        if (!res.ok) {
          toast.error(res.error.message || "VOUCHER UANG JALAN TIDAK DITEMUKAN");
          setTimeout(() => setIsScanning(false), 2000);
          return;
        }

        const voucher = mapScanResponse(res.data);
        setScannedVoucher(voucher);
        setQrToken(token);

        if (voucher.status === "redeemed") {
          toast.error("VOUCHER UANG JALAN SUDAH DICAIRKAN");
        } else {
          toast.success("VOUCHER UANG JALAN BERHASIL DI SCAN");
        }
        setIsScanning(false);
      } catch {
        toast.error("Terjadi kesalahan sistem");
        setTimeout(() => setIsScanning(false), 2000);
      }
    },
    [toast, isScanning, isRedeeming, scannedVoucher],
  );

  const handleManualCodeChange = useCallback((value: string) => {
    setManualCode(sanitizeManualCode(value));
  }, []);

  // A manual code rides the same `?t=` param as a QR token, so it reuses handleScan:
  // same busy-guards, and the code lands in `qrToken` for the redeem call.
  const handleManualLookup = useCallback(async () => {
    if (!MANUAL_CODE_PATTERN.test(manualCode)) return;
    await handleScan(manualCode);
  }, [manualCode, handleScan]);

  const handleRedeem = useCallback(async () => {
    if (!scannedVoucher || !qrToken) return;
    setIsRedeeming(true);
    try {
      const res = await voucherRedemptionApi.redeemVoucher(scannedVoucher.id, qrToken);

      if (res.ok) {
        toast.success("VOUCHER UANG JALAN BERHASIL DICAIRKAN");
        setScannedVoucher(null);
        setQrToken(null);
        setManualCode("");
        window.dispatchEvent(new Event("voucher-redeemed"));
        return;
      }

      toast.error(res.error.message || "VOUCHER UANG JALAN TIDAK DITEMUKAN");
    } catch {
      toast.error("Terjadi kesalahan sistem");
    } finally {
      setIsRedeeming(false);
    }
  }, [scannedVoucher, qrToken, toast]);

  const resetScanner = useCallback(() => {
    setScannedVoucher(null);
    setQrToken(null);
    setManualCode("");
  }, []);

  const handleCameraError = useCallback((kind: CameraErrorKind) => {
    setCameraError(kind);
  }, []);

  const retryCamera = useCallback(() => {
    setCameraError(null);
  }, []);

  return {
    scannedVoucher,
    isScanning,
    isRedeeming,
    cameraError,
    manualCode,
    handleManualCodeChange,
    handleManualLookup,
    handleScan,
    handleRedeem,
    resetScanner,
    handleCameraError,
    retryCamera,
  };
}
