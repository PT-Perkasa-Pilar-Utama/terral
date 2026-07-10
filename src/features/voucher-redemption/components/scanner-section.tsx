"use client";

import { QrCode, Loader2, History } from "lucide-react";
import type { JSX } from "react";
import type { ScannedVoucher } from "../voucher-redemption.presenter";
import Link from "next/link";

type ScannerSectionProps = {
  voucher: ScannedVoucher | null;
  isRedeeming: boolean;
  onRedeem: () => void;
  onCancel: () => void;
  isMobileMode?: boolean; // Untuk menampilkan tombol history khusus mobile
};

export function ScannerSection({
  voucher,
  isRedeeming,
  onRedeem,
  onCancel,
  isMobileMode,
}: ScannerSectionProps): JSX.Element {
  const isDisabled = !voucher || isRedeeming || voucher.status === "redeemed";

  return (
    <div className="flex flex-col border border-gray-200 bg-white rounded-lg overflow-hidden shadow-sm">
      {/* Area Kamera */}
      <div className="relative h-64 sm:h-80 bg-linear-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center overflow-hidden">
        {/* Subtle grid texture instead of a remote stock photo, so this never
            shows a broken-image icon if external hosts are unreachable.
            Swap this block for the real <video> feed once the scanner
            library (e.g. react-qr-reader) is wired up. */}
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.08) 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />

        {/* Scanner Overlay Frame */}
        <div className="absolute inset-0 z-10 flex items-center justify-center">
          <div className="w-48 h-48 sm:w-56 sm:h-56 border-2 border-green-400 relative">
            <div className="absolute top-0 left-0 w-4 h-4 border-t-4 border-l-4 border-white -mt-1 -ml-1"></div>
            <div className="absolute top-0 right-0 w-4 h-4 border-t-4 border-r-4 border-white -mt-1 -mr-1"></div>
            <div className="absolute bottom-0 left-0 w-4 h-4 border-b-4 border-l-4 border-white -mb-1 -ml-1"></div>
            <div className="absolute bottom-0 right-0 w-4 h-4 border-b-4 border-r-4 border-white -mb-1 -mr-1"></div>
          </div>
        </div>
        {!voucher && (
          <div className="absolute z-20 flex flex-col items-center text-white/80">
            <QrCode size={48} strokeWidth={1.5} className="mb-2" />
            <span className="text-sm font-medium drop-shadow-md">Arahkan kamera ke QR Voucher</span>
          </div>
        )}
      </div>

      {/* Detail Voucher */}
      <div className="bg-slate-50 p-3 border-b border-gray-200">
        <h3 className="text-sm font-semibold text-slate-700">Detail Voucher</h3>
      </div>
      <div className="flex flex-col divide-y divide-gray-100">
        <DetailRow label="Nama Sopir" value={voucher?.driverName} />
        <DetailRow label="Nomor Kendaraan" value={voucher?.vehicleNumber} />
        <DetailRow label="Lokasi Tujuan" value={voucher?.destination} />
        <DetailRow label="Tanggal Cetak" value={voucher?.printDate} />
        <DetailRow label="Total Uang Jalan" value={voucher?.totalAmount} isBold />
      </div>

      <div className="p-4 flex flex-col gap-3 mt-auto bg-slate-50">
        {/* Tombol History HANYA MUNCUL di Mobile, HIDE di Desktop */}
        {isMobileMode && (
          <Link href="/voucher-redemption/history" className="w-full lg:hidden">
            <button className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-white border border-gray-300 text-slate-700 rounded-md font-medium text-sm hover:bg-slate-50 transition-colors">
              <History size={16} /> Riwayat Pencairan
            </button>
          </Link>
        )}

        <div className="flex gap-3">
          {/* AC-29.11: "Kembali" cancels locally (no API call) and clears
              the area. Only shown once a voucher is loaded. */}
          {voucher && (
            <button
              onClick={onCancel}
              disabled={isRedeeming}
              className="flex-1 py-2.5 px-4 bg-white border border-gray-300 text-slate-700 rounded-md font-medium text-sm hover:bg-slate-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Kembali
            </button>
          )}

          <button
            onClick={onRedeem}
            disabled={isDisabled}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-md font-medium text-sm transition-colors ${
              isDisabled
                ? "bg-slate-200 text-slate-400 cursor-not-allowed"
                : "bg-blue-600 text-white hover:bg-blue-700"
            }`}
          >
            {isRedeeming ? <Loader2 size={16} className="animate-spin" /> : <span>$</span>}
            Bayar
          </button>
        </div>
      </div>
    </div>
  );
}

function DetailRow({
  label,
  value,
  isBold,
}: {
  label: string;
  value?: string | undefined;
  isBold?: boolean;
}): JSX.Element {
  return (
    <div className="flex justify-between items-center py-3 px-4 text-sm">
      <span className="text-slate-500">{label}</span>
      <span className={`text-slate-900 ${isBold ? "font-bold text-base" : "font-medium"}`}>
        {value || "-"}
      </span>
    </div>
  );
}
