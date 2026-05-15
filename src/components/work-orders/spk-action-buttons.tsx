import type { JSX } from "react";
import { ArrowLeft, Save, Send, Printer } from "lucide-react";
import { Button } from "@/components/button";

export type SpkActionButtonsProps = {
  savedOnce: boolean;
  sentOnce: boolean;
  canSave: boolean;
  canSend: boolean;
  canPrint: boolean;
  isSubmitting: boolean;
  onSave: () => void;
  onSend: () => void;
  onPrint: () => void;
  onBack?: () => void;
};

export function SpkActionButtons({
  savedOnce,
  sentOnce,
  canSave,
  canSend,
  canPrint,
  isSubmitting,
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
        <Button type="button" variant="outline" onClick={handleBack}>
          <ArrowLeft size={14} />
          Kembali
        </Button>
      )}

      {!canPrint && (
        <Button type="button" variant="primary" onClick={onSave} disabled={!canSave}>
          <Save size={14} />
          Simpan
        </Button>
      )}

      <Button type="button" variant="primary" onClick={onSend} disabled={!canSend}>
        <Send size={14} />
        {isSubmitting ? "Mengirim..." : "Kirim"}
      </Button>

      <Button type="button" variant="primary" onClick={onPrint} disabled={!canPrint}>
        <Printer size={14} />
        Cetak
      </Button>
    </div>
  );
}
