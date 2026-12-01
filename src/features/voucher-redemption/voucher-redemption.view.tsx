"use client";

import type { JSX } from "react";
import { useVoucherRedemptionPresenter } from "./voucher-redemption.presenter";
import { ScannerSection } from "./components/scanner-section";
import { HistorySection } from "./components/history-section";
import { PageContainer } from "@/components/page-container";
import { PageHeader } from "@/components/page-header";
import { PageContent } from "@/components/page-content";

export function VoucherRedemptionView(): JSX.Element {
  const presenter = useVoucherRedemptionPresenter();

  return (
    <PageContainer>
      <PageHeader parentTitle="KASIR" title="PENCAIRAN UANG JALAN" hideBackButton={true} />
      <PageContent className="-mt-4">
        <div className="w-full flex flex-col lg:flex-row gap-2">
          <div className="w-full lg:w-[320px] xl:w-[360px] shrink-0">
            <ScannerSection
              voucher={presenter.scannedVoucher}
              isScanning={presenter.isScanning}
              isRedeeming={presenter.isRedeeming}
              cameraError={presenter.cameraError}
              manualCode={presenter.manualCode}
              onManualCodeChange={presenter.handleManualCodeChange}
              onManualLookup={presenter.handleManualLookup}
              onScan={presenter.handleScan}
              onCameraError={presenter.handleCameraError}
              onRetryCamera={presenter.retryCamera}
              onRedeem={presenter.handleRedeem}
              onCancel={presenter.resetScanner}
            />
          </div>

          <div className="hidden lg:flex flex-col flex-1 min-w-0">
            <HistorySection />
          </div>
        </div>
      </PageContent>
    </PageContainer>
  );
}
