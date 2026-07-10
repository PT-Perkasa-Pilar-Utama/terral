"use client";

import { useState, useCallback } from "react";
import { useToast } from "@/hooks/use-toast";
import { voucherRedemptionApi } from "./voucher-redemption.api";

export type ScannedVoucher = {
  id: string;
  driverName: string;
  vehicleNumber: string;
  destination: string;
  printDate: string;
  totalAmount: string;
  status: "Belum Terbayar" | "Terbayar";
};

export function useVoucherRedemptionPresenter() {
  const { toast } = useToast();
  const [scannedVoucher, setScannedVoucher] = useState<ScannedVoucher | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [isRedeeming, setIsRedeeming] = useState(false);

  // Simulasi/Fungsi asli untuk Handle Scan
  const handleScan = useCallback(
    async (token: string) => {
      setIsScanning(true);
      try {
        // Nanti hubungkan dengan scanner library (misal react-qr-reader)
        const res = await voucherRedemptionApi.scanVoucher(token);
        if (res.ok && res.data) {
          setScannedVoucher(res.data as ScannedVoucher); // <-- Tambahkan "as ScannedVoucher"
          toast.success("VOUCHER UANG JALAN BERHASIL DI SCAN");
        } else {
          toast.error("VOUCHER UANG JALAN TIDAK DITEMUKAN");
        }
      } catch (error) {
        toast.error("Terjadi kesalahan sistem");
      } finally {
        setIsScanning(false);
      }
    },
    [toast],
  );

  const handleRedeem = useCallback(async () => {
    if (!scannedVoucher) return;
    setIsRedeeming(true);
    try {
      const res = await voucherRedemptionApi.redeemVoucher(scannedVoucher.id, "dummy-token");
      if (res.ok) {
        toast.success("VOUCHER UANG JALAN BERHASIL DICAIRKAN");
        setScannedVoucher(null); // Reset setelah sukses
        // TODO: Refresh tabel riwayat
      } else {
        toast.error(res.error?.message || "Gagal mencairkan voucher");
      }
    } catch (error) {
      toast.error("Terjadi kesalahan sistem");
    } finally {
      setIsRedeeming(false);
    }
  }, [scannedVoucher, toast]);

  const resetScanner = () => setScannedVoucher(null);

  return {
    scannedVoucher,
    isScanning,
    isRedeeming,
    handleScan,
    handleRedeem,
    resetScanner,
  };
}
