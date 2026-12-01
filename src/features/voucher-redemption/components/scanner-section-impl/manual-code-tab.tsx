import { Loader2 } from "lucide-react";
import type { JSX } from "react";
import Button from "@/components/button";
import { MANUAL_CODE_LENGTH } from "../../voucher-redemption.presenter";

type ManualCodeTabProps = {
  manualCode: string;
  isScanning: boolean;
  isManualDisabled: boolean;
  isLookupDisabled: boolean;
  onManualCodeChange: (value: string) => void;
  onManualLookup: () => void;
};

export function ManualCodeTab({
  manualCode,
  isScanning,
  isManualDisabled,
  isLookupDisabled,
  onManualCodeChange,
  onManualLookup,
}: ManualCodeTabProps): JSX.Element {
  return (
    <div className="w-full h-full flex flex-col justify-center gap-2 px-4">
      <label htmlFor="manual-voucher-code" className="text-sm font-semibold text-slate-800">
        Masukkan Kode Voucher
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
        className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm font-mono tracking-widest bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100"
      />
      <Button
        variant="primary"
        onClick={onManualLookup}
        disabled={isLookupDisabled}
        className="w-full py-2.5"
      >
        {isScanning ? <Loader2 size={16} className="animate-spin" /> : null}
        Cari Voucher
      </Button>
      <p className="text-xs text-gray-400">Masukkan kode unik yang tertera pada voucher.</p>
    </div>
  );
}
