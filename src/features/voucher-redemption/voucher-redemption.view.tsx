"use client";

import type { JSX } from "react";
import { useVoucherRedemptionPresenter } from "./voucher-redemption.presenter";
import { ScannerSection } from "./components/scanner-section";
import { HistorySection } from "./components/history-section";

export function VoucherRedemptionView(): JSX.Element {
  const presenter = useVoucherRedemptionPresenter();

  return (
    <div className="p-4 sm:p-6 bg-slate-50 min-h-full">
      <div className="hidden lg:block mb-6">
        <h1 className="text-xl font-bold text-blue-800 uppercase">Riwayat Pencairan</h1>
      </div>
      <div className="w-full max-w-[1800px] flex flex-col lg:flex-row gap-6">
        <div className="w-full lg:w-[400px] xl:w-[450px] shrink-0">
          <div className="lg:hidden mb-4">
            <h1 className="text-xl font-bold text-blue-800 uppercase">Pencairan Uang Jalan</h1>
          </div>
          <ScannerSection
            voucher={presenter.scannedVoucher}
            isRedeeming={presenter.isRedeeming}
            cameraError={presenter.cameraError}
            onScan={presenter.handleScan}
            onCameraError={presenter.handleCameraError}
            onRetryCamera={presenter.retryCamera}
            onRedeem={presenter.handleRedeem}
            onCancel={presenter.resetScanner}
            isMobileMode={true}
          />
        </div>

        <div className="hidden lg:flex flex-col flex-1">
          <HistorySection />
        </div>
      </div>
    </div>
  );
}
