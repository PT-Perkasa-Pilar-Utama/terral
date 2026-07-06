import type { JSX } from "react";
import Button from "@/components/button";
import { Trash2 } from "lucide-react";

export type DeleteConfirmModalProps = {
  isOpen: boolean;
  title?: string;
  description: React.ReactNode;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: () => void;
  confirmLabel?: string;
  cancelLabel?: string;
};

export function DeleteConfirmModal({
  isOpen,
  title = "Hapus data",
  description,
  isSubmitting,
  onClose,
  onConfirm,
  confirmLabel = "Ya, hapus",
  cancelLabel = "Batal",
}: DeleteConfirmModalProps): JSX.Element | null {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/20 animate-fade-in">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-sm overflow-hidden p-6">
        <div className="w-10 h-10 rounded-full bg-red-50 text-red-500 flex items-center justify-center mb-4 border border-red-100">
          <Trash2 size={20} />
        </div>
        <h2 className="text-base font-bold text-red-600 mb-2">{title}</h2>
        <p className="text-gray-600 mb-6 text-sm">{description}</p>

        <div className="flex justify-start gap-3">
          <Button variant="outline" onClick={onClose} disabled={isSubmitting} className="text-sm">
            {cancelLabel}
          </Button>
          <Button
            variant="outline"
            onClick={onConfirm}
            disabled={isSubmitting}
            className="text-sm text-red-600 border-red-200 bg-red-50 hover:bg-red-100 hover:text-red-700 hover:border-red-300"
          >
            <Trash2 size={16} /> {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
