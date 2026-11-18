import type { JSX } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save, Send, Printer, Loader2 } from "lucide-react";
import Button from "@/components/button";

export type SpkActionButtonsProps = {
  sentOnce: boolean;
  canSave: boolean;
  canSend: boolean;
  canPrint: boolean;
  isSaving?: boolean;
  isSubmitting: boolean;
  hasPrinted: boolean;
  onSave: () => void;
  onSend: () => void;
  onPrint: () => void;
  onClear: () => void;
  onBack?: () => void;
};

export default function SpkActionButtons({
  sentOnce,
  canSave,
  canSend,
  canPrint,
  isSaving = false,
  isSubmitting,
  hasPrinted,
  onSave,
  onSend,
  onPrint,
  onClear,
  onBack,
}: SpkActionButtonsProps): JSX.Element {
  const router = useRouter();

  const handleBack = () => {
    if (onBack) onBack();
    else router.back();
  };

  return (
    <div className="flex flex-wrap items-center justify-end gap-2.5 mt-10 w-full">
      {!sentOnce && (
        <Button
          type="button"
          variant="outline"
          onClick={onClear}
          disabled={isSaving || isSubmitting}
        >
          Clear
        </Button>
      )}
      {sentOnce && (
        <Button type="button" variant="outline" onClick={handleBack} disabled={!hasPrinted}>
          <ArrowLeft size={14} />
          Kembali
        </Button>
      )}

      {!canPrint && (
        <Button
          type="button"
          variant="primary"
          onClick={onSave}
          disabled={!canSave || isSaving}
          title={!canSave ? "Isi semua field wajib untuk menyimpan" : undefined}
        >
          {isSaving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
          {isSaving ? "Menyimpan..." : "Simpan"}
        </Button>
      )}

      <Button
        type="button"
        variant="primary"
        onClick={onSend}
        disabled={!canSend || isSubmitting}
        title={!canSend ? "Simpan SPK terlebih dahulu untuk mengirim" : undefined}
      >
        {isSubmitting ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
        {isSubmitting ? "Mengirim..." : "Kirim"}
      </Button>

      <Button
        type="button"
        variant="primary"
        onClick={onPrint}
        disabled={!canPrint}
        title={!canPrint ? "Kirim SPK terlebih dahulu untuk mencetak" : undefined}
      >
        <Printer size={14} />
        Cetak
      </Button>
    </div>
  );
}
