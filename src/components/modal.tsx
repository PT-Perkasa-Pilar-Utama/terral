"use client";

import type { JSX, ReactNode } from "react";
import { useEffect, useRef, useCallback } from "react";
import { X } from "lucide-react";

const SIZE_CLASSES = {
  sm: "max-w-md",
  md: "max-w-lg",
  lg: "max-w-2xl",
} as const;

export type ModalProps = {
  open: boolean;
  onCloseAction: () => void;
  title: string;
  children: ReactNode;
  size?: keyof typeof SIZE_CLASSES;
};

export function Modal({
  open,
  onCloseAction,
  title,
  children,
  size = "md",
}: ModalProps): JSX.Element {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleBackdropClick = useCallback(
    (e: React.MouseEvent<HTMLDialogElement>) => {
      if (e.target === dialogRef.current) {
        onCloseAction();
      }
    },
    [onCloseAction],
  );

  const handleCancel = useCallback(
    (e: React.SyntheticEvent<HTMLDialogElement>) => {
      e.preventDefault();
      onCloseAction();
    },
    [onCloseAction],
  );

  return (
    <dialog
      ref={dialogRef}
      onClick={handleBackdropClick}
      onCancel={handleCancel}
      className={`${SIZE_CLASSES[size]} w-full shadow-xl border border-gray-200 p-0 backdrop:bg-black/40 backdrop:backdrop-blur-sm`}
    >
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
        <h2 className="text-base font-semibold text-gray-900">{title}</h2>
        <button
          type="button"
          onClick={onCloseAction}
          className="rounded-md p-1 text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors cursor-pointer"
          aria-label="Tutup"
        >
          <X size={18} />
        </button>
      </div>

      <div className="px-6 py-5 max-h-[70vh] overflow-y-auto">{children}</div>
    </dialog>
  );
}
