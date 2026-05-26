import type { JSX } from "react";
import { ArrowLeft, Save, Send, Printer } from "lucide-react";
import Button from "@/components/button";

export type SpkActionButtonsProps = {
  savedOnce: boolean;
  sentOnce: boolean;
  canSave: boolean;
  canSend: boolean;
  canPrint: boolean;
  isSubmitting: boolean;
  hasPrinted: boolean;
  onSave: () => void;
  onSend: () => void;
  onPrint: () => void;
  onBack?: () => void;
};

export default function SpkActionButtons({
  savedOnce,
  sentOnce,
  canSave,
  canSend,
  canPrint,
  isSubmitting,
  hasPrinted,
  onSave,
  onSend,
  onPrint,
  onBack,
}: SpkActionButtonsProps): JSX.Element {
  const handleBack = () => {
    if (onBack) onBack();
    else window.history.back();
  };

  return (
    <div className="flex flex-wrap items-center justify-end gap-2.5 mt-10 w-full">
      {!sentOnce && !savedOnce && (
        <Button type="button" variant="outline" onClick={handleBack}>
          Batal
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
          disabled={!canSave}
          title={!canSave ? "Isi semua field wajib untuk menyimpan" : undefined}
        >
          <Save size={14} />
          Simpan
        </Button>
      )}

      <Button
        type="button"
        variant="primary"
        onClick={onSend}
        disabled={!canSend}
        title={!canSend ? "Simpan SPK terlebih dahulu untuk mengirim" : undefined}
      >
        <Send size={14} />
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
