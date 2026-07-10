"use client";

import { useCallback, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { voucherRedemptionApi } from './voucher-redemption.api';
import type { ScanVoucherResponseData } from './voucher-redemption.api';

export type VoucherRedeemStatus = "active" | "redeemed";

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

// Maps GET /documents/vouchers/scan (api-specs/04-documents.md) to the
// "Informasi Voucher" shape the view renders.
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
  handleScan: (token: string) => Promise<void>;
  handleRedeem: () => Promise<void>;
  resetScanner: () => void;
} {
  const { toast } = useToast();
  const [scannedVoucher, setScannedVoucher] = useState<ScannedVoucher | null>(null);
  // The QR token from the scan is required again on redeem (?t=<qr_token>),
  // so it has to be held alongside the mapped voucher, not just the id.
  const [qrToken, setQrToken] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [isRedeeming, setIsRedeeming] = useState(false);

  const handleScan = useCallback(
    async (token: string) => {
      setIsScanning(true);
      try {
        const res = await voucherRedemptionApi.scanVoucher(token);

        if (!res.ok || !res.data) {
          // NOT_FOUND covers unknown token, an invalidated/stale token
          // (AC-29.12), and a non-voucher QR (AC-29.13).
          toast.error("VOUCHER UANG JALAN TIDAK DITEMUKAN");
          return;
        }

        const voucher = mapScanResponse(res.data);
        setScannedVoucher(voucher);
        setQrToken(token);

        if (voucher.status === "redeemed") {
          // Scan on an already-redeemed voucher still resolves 200 (not an
          // error). "Informasi Voucher" renders with "Bayar" disabled
          // (AC-29.10) alongside this fail pop-up (AC-29.09).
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
    [toast],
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

      // ALREADY_REDEEMED and QR_INVALIDATED/NOT_FOUND map to different UI
      // copy per api-specs/04-documents.md POST .../redeem error table.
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

  // AC-29.11: "Kembali" cancels locally, no API call, and clears the area.
  const resetScanner = useCallback(() => {
    setScannedVoucher(null);
    setQrToken(null);
  }, []);

  return {
    scannedVoucher,
    isScanning,
    isRedeeming,
    handleScan,
    handleRedeem,
    resetScanner,
  };
}
