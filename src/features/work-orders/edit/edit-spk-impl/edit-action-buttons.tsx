import type { JSX } from "react";
import { ArrowLeft, Save, Send, Loader2 } from "lucide-react";
import Button from "@/components/button";

export type EditActionButtonsProps = {
  canSave: boolean;
  canSend: boolean;
  isSaving: boolean;
  isSubmitting: boolean;
  savedOnce: boolean;
  onSaveAction: () => void;
  onSendAction: () => void;
  onBackAction: () => void;
};

export function EditActionButtons({
  canSave,
  canSend,
  isSaving,
  isSubmitting,
  savedOnce,
  onSaveAction,
  onSendAction,
  onBackAction,
}: EditActionButtonsProps): JSX.Element {
  return (
    <div className="flex flex-wrap items-center justify-end gap-2.5 mt-10 w-full">
      {!savedOnce && (
        <Button type="button" variant="outline" onClick={onBackAction}>
          Batal
        </Button>
      )}

      {savedOnce && (
        <Button type="button" variant="outline" onClick={onBackAction}>
          <ArrowLeft size={14} />
          Kembali
        </Button>
      )}

      <Button
        type="button"
        variant="primary"
        onClick={onSaveAction}
        disabled={!canSave || isSaving}
        title={!canSave ? "Edit minimal satu field untuk menyimpan" : undefined}
      >
        {isSaving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
        {isSaving ? "Menyimpan..." : "Simpan"}
      </Button>

      <Button
        type="button"
        variant="primary"
        onClick={onSendAction}
        disabled={!canSend || isSubmitting}
        title={!canSend ? "Simpan SPK terlebih dahulu untuk mengirim" : undefined}
      >
        {isSubmitting ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
        {isSubmitting ? "Mengirim..." : "Kirim"}
      </Button>
    </div>
  );
}
