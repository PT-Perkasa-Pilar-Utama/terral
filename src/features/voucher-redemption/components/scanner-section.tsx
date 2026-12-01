"use client";

import { Loader2, History } from "lucide-react";
import type { JSX } from "react";
import { useState } from "react";
import Link from "next/link";
import Button from "@/components/button";
import { MANUAL_CODE_LENGTH } from "../voucher-redemption.presenter";
import type { ScannedVoucher, CameraErrorKind } from "../voucher-redemption.presenter";
import { ManualCodeTab } from "./scanner-section-impl/manual-code-tab";
import { ScanTab } from "./scanner-section-impl/scan-tab";
import { ScannerTabButton } from "./scanner-section-impl/scanner-tab-button";

type ScannerSectionProps = {
  voucher: ScannedVoucher | null;
  isScanning: boolean;
  isRedeeming: boolean;
  cameraError: CameraErrorKind;
  manualCode: string;
  onManualCodeChange: (value: string) => void;
  onManualLookup: () => void;
  onScan: (token: string) => void;
  onCameraError: (kind: CameraErrorKind) => void;
  onRetryCamera: () => void;
  onRedeem: () => void;
  onCancel: () => void;
};

export function ScannerSection({
  voucher,
  isScanning,
  isRedeeming,
  cameraError,
  manualCode,
  onManualCodeChange,
  onManualLookup,
  onScan,
  onCameraError,
  onRetryCamera,
  onRedeem,
  onCancel,
}: ScannerSectionProps): JSX.Element {
  const isDisabled = !voucher || isRedeeming || voucher.status === "redeemed";
  const isManualDisabled = isScanning || isRedeeming || Boolean(voucher);
  const isLookupDisabled = isManualDisabled || manualCode.length !== MANUAL_CODE_LENGTH;
  const [activeTab, setActiveTab] = useState<"scan" | "manual">("scan");

  return (
    <div className="flex flex-col border-r border-b border-gray-200 bg-white overflow-hidden h-full">
      <div className="relative h-72 sm:h-80 flex flex-col overflow-hidden z-0 bg-white">
        <div className="p-2 border-b border-gray-200 bg-white shrink-0">
          <div className="flex items-center justify-between border border-gray-300 rounded-md divide-x divide-gray-300 overflow-hidden">
            <ScannerTabButton
              label="Scan QR"
              active={activeTab === "scan"}
              onClick={() => setActiveTab("scan")}
            />
            <ScannerTabButton
              label="Kode Voucher"
              active={activeTab === "manual"}
              onClick={() => setActiveTab("manual")}
            />
          </div>
        </div>

        <div
          className={`relative flex-1 flex items-center justify-center overflow-hidden ${
            activeTab === "scan"
              ? "bg-linear-to-br from-slate-900 via-slate-800 to-slate-900"
              : "bg-white"
          }`}
        >
          {activeTab === "manual" ? (
            <ManualCodeTab
              manualCode={manualCode}
              isScanning={isScanning}
              isManualDisabled={isManualDisabled}
              isLookupDisabled={isLookupDisabled}
              onManualCodeChange={onManualCodeChange}
              onManualLookup={onManualLookup}
            />
          ) : (
            <ScanTab
              voucher={voucher}
              isScanning={isScanning}
              isRedeeming={isRedeeming}
              cameraError={cameraError}
              onScan={onScan}
              onCameraError={onCameraError}
              onRetryCamera={onRetryCamera}
            />
          )}
        </div>
      </div>

      <div className="bg-slate-100 px-4 py-2.5 border-y border-gray-200">
        <h3 className="text-sm font-semibold text-slate-800">Detail Voucher</h3>
      </div>
      <div className="flex flex-col divide-y divide-gray-200">
        <DetailRow label="Nama Sopir" value={voucher?.driverName} />
        <DetailRow label="Nomor Kendaraan" value={voucher?.vehicleNumber} />
        <DetailRow label="Lokasi Tujuan" value={voucher?.destination} />
        <DetailRow label="Tanggal Cetak" value={voucher?.printDate} />
        <DetailRow label="Total Uang Jalan" value={voucher?.totalAmount} />
        <div className="py-2 px-4 flex flex-col gap-3 mt-auto bg-slate-50">
          <Link href="/voucher-redemption/history" className="w-full lg:hidden">
            <button className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-white border border-gray-300 text-slate-700 rounded-md font-medium text-sm hover:bg-slate-50 transition-colors">
              <History size={16} /> Riwayat Pencairan
            </button>
          </Link>

          <div className="flex gap-3">
            {voucher && (
              <Button
                variant="outline"
                onClick={onCancel}
                disabled={isRedeeming}
                className="w-full min-w-0 !shrink py-2.5"
              >
                Kembali
              </Button>
            )}

            <Button
              variant="primary"
              onClick={onRedeem}
              disabled={isDisabled}
              title={isDisabled ? "Scan voucher yang belum dicairkan terlebih dahulu" : undefined}
              className="w-full min-w-0 !shrink py-2"
            >
              {isRedeeming ? <Loader2 size={16} className="animate-spin" /> : <span>$</span>}
              Bayar
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value?: string | undefined }): JSX.Element {
  return (
    <div className="flex justify-between items-center py-2 px-4 text-sm">
      <span className="text-slate-500">{label}</span>
      <span className="text-right text-slate-900 font-bold">{value || "-"}</span>
    </div>
  );
}
