import { CameraOff, ShieldAlert } from "lucide-react";
import type { JSX } from "react";
import type { CameraErrorKind } from "../../voucher-redemption.presenter";

type CameraErrorStateProps = {
  kind: Exclude<CameraErrorKind, null>;
  onRetry: () => void;
};

export function CameraErrorState({ kind, onRetry }: CameraErrorStateProps): JSX.Element {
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
