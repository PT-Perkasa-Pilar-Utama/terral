"use client";

import { QrCode, Loader2, History, CameraOff, ShieldAlert } from "lucide-react";
import type { JSX } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import Button from "@/components/button";
import type { IScannerError } from "@yudiel/react-qr-scanner";
import { MANUAL_CODE_LENGTH } from "../voucher-redemption.presenter";
import type { ScannedVoucher, CameraErrorKind } from "../voucher-redemption.presenter";

const Scanner = dynamic(
  async () => {
    const mod = await import("@yudiel/react-qr-scanner");
    mod.setZXingModuleOverrides({
      locateFile: (path: string) => `/wasm/${path}`,
    });
    return mod.Scanner;
  },
  { ssr: false },
);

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

  return (
    <div className="flex flex-col border-r border-b border-gray-200 bg-white overflow-hidden h-full">
      <div className="relative h-72 sm:h-80 bg-linear-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center overflow-hidden z-0">
        {cameraError ? (
          <CameraErrorState kind={cameraError} onRetry={onRetryCamera} />
        ) : (
          <>
            <Scanner
              paused={isScanning || !!voucher || isRedeeming}
              sound={false}
              onScan={(results) => {
                const token = results[0]?.rawValue;
                if (token) onScan(token);
              }}
              onError={(error: IScannerError) => {
                onCameraError(
                  error.kind === "permission-denied" ? "permission-denied" : "no-camera",
                );
              }}
              components={{ finder: false }}
              styles={{
                container: { width: "100%", height: "100%" },
                video: { objectFit: "cover" },
              }}
            />

            <div className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none">
              <div className="w-60 h-60 sm:w-64 sm:h-64 border-2 border-green-400 relative">
                <div className="absolute top-0 left-0 w-4 h-4 border-t-4 border-l-4 border-white -mt-1 -ml-1"></div>
                <div className="absolute top-0 right-0 w-4 h-4 border-t-4 border-r-4 border-white -mt-1 -mr-1"></div>
                <div className="absolute bottom-0 left-0 w-4 h-4 border-b-4 border-l-4 border-white -mb-1 -ml-1"></div>
                <div className="absolute bottom-0 right-0 w-4 h-4 border-b-4 border-r-4 border-white -mb-1 -mr-1"></div>
              </div>
            </div>
            {!voucher && (
              <div className="absolute z-10 flex flex-col items-center text-white/80 pointer-events-none">
                <QrCode size={48} strokeWidth={1.5} className="mb-2" />
                <span className="text-sm font-medium drop-shadow-md">
                  Arahkan kamera ke QR Voucher
                </span>
              </div>
            )}
          </>
        )}
      </div>

      <div className="flex items-end gap-3 px-4 py-3 border-b border-gray-200 bg-white">
        <div className="flex flex-col gap-1 flex-1 min-w-0">
          <label htmlFor="manual-voucher-code" className="text-xs font-medium text-slate-600">
            Kode Voucher
          </label>
          <input
            id="manual-voucher-code"
            type="text"
            value={manualCode}
            onChange={(event) => onManualCodeChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !isLookupDisabled) onManualLookup();
            }}
            disabled={isManualDisabled}
            maxLength={MANUAL_CODE_LENGTH}
            placeholder="Contoh: C7A1F9E2"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm font-mono tracking-widest disabled:bg-gray-100"
          />
        </div>
        <Button
          variant="outline"
          onClick={onManualLookup}
          disabled={isLookupDisabled}
          className="shrink-0 py-2.5"
        >
          {isScanning ? <Loader2 size={16} className="animate-spin" /> : null}
          Cari
        </Button>
      </div>

      <div className="bg-slate-100 px-4 py-3 border-b border-gray-200">
        <h3 className="text-sm font-semibold text-slate-800">Detail Voucher</h3>
      </div>
      <div className="flex flex-col divide-y divide-gray-200">
        <DetailRow label="Nama Sopir" value={voucher?.driverName} />
        <DetailRow label="Nomor Kendaraan" value={voucher?.vehicleNumber} />
        <DetailRow label="Lokasi Tujuan" value={voucher?.destination} />
        <DetailRow label="Tanggal Cetak" value={voucher?.printDate} />
        <DetailRow label="Total Uang Jalan" value={voucher?.totalAmount} />
        <div className="p-4 flex flex-col gap-3 mt-auto bg-slate-50">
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
              className="w-full min-w-0 !shrink py-2.5"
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

type CameraErrorStateProps = {
  kind: Exclude<CameraErrorKind, null>;
  onRetry: () => void;
};

function CameraErrorState({ kind, onRetry }: CameraErrorStateProps): JSX.Element {
  const isPermissionDenied = kind === "permission-denied";

  return (
    <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 px-6 text-center text-white/90">
      {isPermissionDenied ? (
        <ShieldAlert size={40} strokeWidth={1.5} className="text-amber-400" />
      ) : (
        <CameraOff size={40} strokeWidth={1.5} className="text-slate-400" />
      )}
      <span className="text-base font-medium">
        {isPermissionDenied
          ? "Izinkan akses kamera untuk melakukan scan voucher"
          : "Kamera tidak terdeteksi"}
      </span>
      {isPermissionDenied && (
        <span className="text-xs text-white/70 max-w-[240px]">
          Jika Anda sebelumnya memblokir kamera, izinkan secara manual melalui pengaturan di URL bar
          browser.
        </span>
      )}
      <button
        onClick={onRetry}
        className="py-2 px-4 bg-white text-slate-800 rounded-md font-medium text-sm hover:bg-slate-100 transition-colors"
      >
        Coba Lagi
      </button>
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
