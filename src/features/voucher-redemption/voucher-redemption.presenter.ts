"use client";

import { useCallback, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { voucherRedemptionApi } from "./voucher-redemption.api";
import type { ScanVoucherResponseData } from "./voucher-redemption.api";

export type VoucherRedeemStatus = "active" | "redeemed";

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

const dateFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "Asia/Jakarta",
});

const currencyFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

function mapScanResponse(data: ScanVoucherResponseData): ScannedVoucher {
  return {
    id: data.voucher_id,
    driverName: data.driver_name,
    vehicleNumber: data.vehicle_plate_number,
    destination: data.destination_location_name,
    printDate: dateFormatter.format(new Date(data.printed_at)),
    totalAmount: currencyFormatter.format(data.amount),
    status: data.status,
  };
}

export function useVoucherRedemptionPresenter(): {
  scannedVoucher: ScannedVoucher | null;
  isScanning: boolean;
  isRedeeming: boolean;
  cameraError: CameraErrorKind;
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

  const handleScan = useCallback(
    async (token: string) => {
      // Scanner mode is continuous; ignore further reads while a voucher is
      // already loaded or a scan/redeem is in flight (AC-29: one voucher at
      // a time in the "Informasi Voucher" area).
      if (isScanning || isRedeeming || scannedVoucher) return;

      setIsScanning(true);
      try {
        const res = await voucherRedemptionApi.scanVoucher(token);

        if (!res.ok || !res.data) {
          // NOT_FOUND covers unknown token, an invalidated/stale toke
          toast.error("VOUCHER UANG JALAN TIDAK DITEMUKAN");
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
      } catch {
        toast.error("Terjadi kesalahan sistem");
      } finally {
        setIsScanning(false);
      }
    },
    [toast, isScanning, isRedeeming, scannedVoucher],
  );

  const handleRedeem = useCallback(async () => {
    if (!scannedVoucher || !qrToken) return;
    setIsRedeeming(true);
    try {
      const res = await voucherRedemptionApi.redeemVoucher(scannedVoucher.id, qrToken);

      if (res.ok) {
        toast.success("VOUCHER UANG JALAN BERHASIL DICAIRKAN");
        setScannedVoucher(null);
        setQrToken(null);
        return;
      }

      if (res.error?.code === "ALREADY_REDEEMED") {
        toast.error("VOUCHER UANG JALAN SUDAH DICAIRKAN");
      } else {
        toast.error("VOUCHER UANG JALAN TIDAK DITEMUKAN");
      }
    } catch {
      toast.error("Terjadi kesalahan sistem");
    } finally {
      setIsRedeeming(false);
    }
  }, [scannedVoucher, qrToken, toast]);

  const resetScanner = useCallback(() => {
    setScannedVoucher(null);
    setQrToken(null);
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
    handleScan,
    handleRedeem,
    resetScanner,
    handleCameraError,
    retryCamera,
  };
}
