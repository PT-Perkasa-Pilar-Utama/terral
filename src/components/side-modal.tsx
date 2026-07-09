import type { JSX, ReactNode } from "react";
import { X, Save } from "lucide-react";
import Button from "@/components/button";

export type SideModalProps = {
  title: string;
  subtitle?: string;
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
  isSubmitting?: boolean;
  submitLabel?: string;
  cancelLabel?: string;
  formId?: string;
};

export function SideModal({
  title,
  subtitle,
  isOpen,
  onClose,
  children,
  isSubmitting,
  submitLabel = "Simpan",
  cancelLabel = "Batal",
  formId,
}: SideModalProps): JSX.Element | null {
  return (
    <div
      aria-hidden={!isOpen}
      inert={!isOpen ? true : undefined}
      className={`fixed inset-0 z-50 flex justify-end bg-black/20 transition-opacity duration-300 ${
        isOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
      }`}
    >
      <div
        className={`bg-white w-full max-w-md h-full shadow-2xl flex flex-col transform transition-transform duration-300 ease-in-out ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 shrink-0">
          <h2 className="text-lg font-bold text-red-600 uppercase">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1">
          {subtitle && <p className="text-sm text-gray-500 mb-6">{subtitle}</p>}
          {children}
        </div>

        <div className="px-6 py-4 border-t border-gray-200 bg-white flex justify-end gap-3 shrink-0">
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            {cancelLabel}
          </Button>
          <Button type="submit" form={formId} variant="primary" disabled={isSubmitting}>
            <Save size={16} /> {submitLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
