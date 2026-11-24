import { QrCode } from "lucide-react";
import type { JSX } from "react";
import dynamic from "next/dynamic";
import type { IScannerError } from "@yudiel/react-qr-scanner";
import type { ScannedVoucher, CameraErrorKind } from "../../voucher-redemption.presenter";
import { CameraErrorState } from "./camera-error-state";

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

type ScanTabProps = {
  voucher: ScannedVoucher | null;
  isScanning: boolean;
  isRedeeming: boolean;
  cameraError: CameraErrorKind;
  onScan: (token: string) => void;
  onCameraError: (kind: CameraErrorKind) => void;
  onRetryCamera: () => void;
};

export function ScanTab({
  voucher,
  isScanning,
  isRedeeming,
  cameraError,
  onScan,
  onCameraError,
  onRetryCamera,
}: ScanTabProps): JSX.Element {
  if (cameraError) {
    return <CameraErrorState kind={cameraError} onRetry={onRetryCamera} />;
  }

  return (
    <>
      <Scanner
        paused={isScanning || !!voucher || isRedeeming}
        sound={false}
        onScan={(results) => {
          const token = results[0]?.rawValue;
          if (token) onScan(token);
        }}
        onError={(error: IScannerError) => {
          onCameraError(error.kind === "permission-denied" ? "permission-denied" : "no-camera");
        }}
        components={{ finder: false }}
        styles={{
          container: { width: "100%", height: "100%" },
          video: { objectFit: "cover" },
        }}
      />

      <div className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none">
        <div className="w-48 h-48 sm:w-56 sm:h-56 border-2 border-green-400 relative">
          <div className="absolute top-0 left-0 w-4 h-4 border-t-4 border-l-4 border-white -mt-1 -ml-1"></div>
          <div className="absolute top-0 right-0 w-4 h-4 border-t-4 border-r-4 border-white -mt-1 -mr-1"></div>
          <div className="absolute bottom-0 left-0 w-4 h-4 border-b-4 border-l-4 border-white -mb-1 -ml-1"></div>
          <div className="absolute bottom-0 right-0 w-4 h-4 border-b-4 border-r-4 border-white -mb-1 -mr-1"></div>
        </div>
      </div>
      {!voucher && (
        <div className="absolute z-10 flex flex-col items-center text-white/80 pointer-events-none">
          <QrCode size={48} strokeWidth={1.5} className="mb-2" />
          <span className="text-sm font-medium drop-shadow-md">Arahkan kamera ke QR Voucher</span>
        </div>
      )}
    </>
  );
}
