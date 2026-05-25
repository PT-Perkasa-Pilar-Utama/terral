"use client";

import type { JSX } from "react";
import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { MoreVertical, Edit2, Printer, Loader2, FileText, CheckSquare } from "lucide-react";
import { ongoingListApi } from "../ongoing-list.api";
import type { WorkOrderListItem } from "@/modules/work-orders/work-orders.schema";
import { useToast } from "@/hooks/use-toast";

export type ActionMenuProps = {
  item: WorkOrderListItem;
  userRole?: string | undefined;
};

export default function ActionMenu({ item, userRole }: ActionMenuProps): JSX.Element {
  const isFieldman2 = userRole === "fieldman_2";

  const [isOpen, setIsOpen] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const [isReprinting, setIsReprinting] = useState(false);

  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  const hasTravelAllowance = item.travel_allowance_amount > 0;
  const hasAdditionalAllowance = item.additional_travel_allowance_amount > 0;

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        event.target instanceof Node &&
        menuRef.current &&
        !menuRef.current.contains(event.target) &&
        !buttonRef.current?.contains(event.target)
      ) {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleToggle = () => {
    if (!buttonRef.current) return;
    const rect = buttonRef.current.getBoundingClientRect();

    let calcLeft = rect.left - 200;
    if (calcLeft < 10) calcLeft = 10;
    else if (calcLeft + 224 > window.innerWidth) calcLeft = window.innerWidth - 234;

    setPosition({ top: rect.bottom + 8, left: calcLeft });
    setIsOpen((prev) => !prev);
  };

  const handleReprintPrimary = async () => {
    if (!item.primary_voucher_id) {
      toast.error("ID Voucher tidak ditemukan");
      return;
    }

    setIsReprinting(true);
    const res = await ongoingListApi.reprintPrimaryVoucher(item.primary_voucher_id);
    setIsReprinting(false);

    if (res.ok) {
      setIsOpen(false);
      window.open(res.data.print_url, "_blank");
    } else {
      toast.error(res.error.message || "Gagal mencetak ulang voucher");
    }
  };

  const handleReprintAdditional = async () => {
    if (!item.additional_voucher_id) {
      toast.error("ID Voucher Tambahan tidak ditemukan");
      return;
    }

    setIsReprinting(true);
    const res = await ongoingListApi.reprintAdditionalVoucher(item.additional_voucher_id);
    setIsReprinting(false);

    if (res.ok) {
      setIsOpen(false);
      window.open(res.data.print_url, "_blank");
    } else {
      toast.error(res.error.message || "Gagal mencetak ulang voucher tambahan");
    }
  };

  return (
    <>
      <button
        ref={buttonRef}
        onClick={handleToggle}
        className="p-1.5 rounded text-gray-500 hover:bg-gray-100 transition-colors"
        aria-label="Aksi"
      >
        <MoreVertical size={16} />
      </button>

      {isOpen && (
        <div
          ref={menuRef}
          className="fixed w-56 rounded-md shadow-lg bg-white ring-1 ring-gray-300 z-99999 animate-fade-in"
          style={{
            top: position.top,
            left: position.left,
          }}
        >
          <div className="py-1 text-left">
            {isFieldman2 ? (
              <>
                <Link
                  href={`/work-orders/${item.id}/detail`}
                  className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                >
                  <FileText size={14} className="mr-3 text-gray-400" />
                  Lihat SPK
                </Link>

                <Link
                  href={`/work-orders/${item.id}/process`}
                  className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 text-left"
                >
                  <CheckSquare size={14} className="mr-3 text-gray-400" />
                  Selesai
                </Link>
              </>
            ) : (
              <>
                <Link
                  href={`/work-orders/${item.id}/edit`}
                  className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                >
                  <Edit2 size={14} className="mr-3 text-gray-400" />
                  Edit SPK
                </Link>

                <Link
                  href={`/print/work-orders/${item.id}`}
                  target="_blank"
                  onClick={() => setIsOpen(false)}
                  className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                >
                  <Printer size={14} className="mr-3 text-gray-400" />
                  Reprint SPK
                </Link>

                {hasTravelAllowance && (
                  <button
                    onClick={handleReprintPrimary}
                    disabled={isReprinting}
                    title={isReprinting ? "Sedang mencetak ulang voucher" : undefined}
                    className="w-full flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed text-left"
                  >
                    {isReprinting ? (
                      <Loader2 size={14} className="mr-3 text-gray-400 animate-spin" />
                    ) : (
                      <Printer size={14} className="mr-3 text-gray-400" />
                    )}
                    Reprint Voucher UJ
                  </button>
                )}

                {hasAdditionalAllowance && (
                  <button
                    onClick={handleReprintAdditional}
                    disabled={isReprinting}
                    title={isReprinting ? "Sedang mencetak ulang voucher tambahan" : undefined}
                    className="w-full flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed text-left"
                  >
                    {isReprinting ? (
                      <Loader2 size={14} className="mr-3 text-gray-400 animate-spin" />
                    ) : (
                      <Printer size={14} className="mr-3 text-gray-400" />
                    )}
                    Print Voucher UJ Tambahan
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
