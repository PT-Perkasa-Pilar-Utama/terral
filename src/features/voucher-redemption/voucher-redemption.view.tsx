"use client";

import type { JSX } from "react";
import { useVoucherRedemptionPresenter } from "./voucher-redemption.presenter";
import { ScannerSection } from "./components/scanner-section";
import { HistorySection } from "./components/history-section";

export function VoucherRedemptionView(): JSX.Element {
  const presenter = useVoucherRedemptionPresenter();

  return (
    <div className="p-4 sm:p-6 bg-slate-50 min-h-full">
      <div className="w-full max-w-[1800px] flex flex-col lg:flex-row gap-6">
        {/* Kolom Kiri: Scanner (Lebar tetap di desktop, full di mobile) */}
        <div className="w-full lg:w-[400px] xl:w-[450px] shrink-0">
          {/* isMobileMode={true} berarti akan memunculkan tombol Riwayat di layar kecil.
              Gunakan class LG untuk menyembunyikan tombol itu di desktop karena riwayatnya sudah ada di kanan */}
          <div className="lg:hidden mb-4">
            <h1 className="text-xl font-bold text-blue-800 uppercase">Pencairan Uang Jalan</h1>
          </div>
          <ScannerSection
            voucher={presenter.scannedVoucher}
            isRedeeming={presenter.isRedeeming}
            onRedeem={presenter.handleRedeem}
            onCancel={presenter.resetScanner}
            isMobileMode={true}
          />
        </div>

        {/* Kolom Kanan: History (Hanya muncul di layar lg / Desktop) */}
        <div className="hidden lg:flex flex-col flex-1">
          <HistorySection />
        </div>
      </div>
    </div>
  );
}
