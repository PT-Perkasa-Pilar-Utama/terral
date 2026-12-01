"use client";

import type { JSX } from "react";
import { X } from "lucide-react";
import type { WorkOrderDetail } from "@/modules/work-orders/work-orders.schema";
import { formatDisplayDateIndo, formatCurrency, formatTime } from "@/lib/utils";
import { getSpkDisplayNumber } from "@/features/work-orders/routing";
import { PageHeader } from "@/components/page-header";
import { PageContent } from "@/components/page-content";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  TableEmpty,
} from "@/components/table";

export type RedemptionHistoryModalProps = {
  workOrder: WorkOrderDetail;
  open: boolean;
  onCloseAction: () => void;
};

type RedemptionRow = {
  voucherType: string;
  voucherId: string;
  voucherNumber: string;
  issuedAt: string;
  redeemedAt: string | null;
  status: "active" | "invalidated" | "redeemed";
  amount: number;
  receivedBy: string | null;
  redeemedBy: string | null;
};

function buildRedemptionRows(wo: WorkOrderDetail): RedemptionRow[] {
  return wo.voucher_redemptions
    .map((vr) => ({
      voucherType: vr.type === "primary" ? "Voucher UJ" : "Voucher UJ Tambahan",
      voucherId: vr.id,
      voucherNumber: vr.voucher_number,
      issuedAt: vr.issued_at,
      redeemedAt: vr.redeemed_at,
      status: vr.status,
      amount: vr.amount,
      receivedBy: vr.status === "redeemed" ? vr.received_by_name || wo.driver.name : null,
      redeemedBy: vr.redeemed_by_name,
    }))
    .sort((a, b) => new Date(a.issuedAt).getTime() - new Date(b.issuedAt).getTime());
}
import { TotalCard } from "@/components/total-card";

export function RedemptionHistoryModal({
  workOrder,
  open,
  onCloseAction,
}: RedemptionHistoryModalProps): JSX.Element | null {
  if (!open) return null;

  const rows = buildRedemptionRows(workOrder);

  const totalVoucher = rows.length;
  const totalRedeemed = workOrder.total_redemptions_count;
  const totalAmountRedeemed = rows
    .filter((r) => r.status === "redeemed")
    .reduce((sum, r) => sum + r.amount, 0);

  return (
    <div className="flex-1 flex flex-col bg-gray-50 w-full animate-in fade-in duration-200">
      <PageHeader
        parentTitle={getSpkDisplayNumber(workOrder)}
        title="RIWAYAT PENCAIRAN"
        hideBackButton={true}
        rightSlot={
          <button
            type="button"
            onClick={onCloseAction}
            className="text-gray-500 hover:text-gray-700 cursor-pointer p-1"
            aria-label="Tutup"
          >
            <X size={20} strokeWidth={1.5} />
          </button>
        }
      />

      <PageContent description="Riwayat pencairan voucher uang jalan untuk SPK ini. Lihat status pencairan dan detail voucher yang sudah dicetak.">
        <div className="space-y-4">
          <div className="border-y border-gray-200 w-full">
            <div className="grid grid-cols-1 sm:grid-cols-3 lg:max-w-3xl">
              <TotalCard
                label="Total Voucher"
                value={totalVoucher}
                color="blue"
                className="bg-blue-50"
              />
              <TotalCard
                label="Total Pencairan"
                value={totalRedeemed}
                color="green"
                className="bg-green-50"
              />
              <TotalCard
                label="Total Uang Jalan"
                value={formatCurrency(totalAmountRedeemed)}
                color="purple"
                className="bg-purple-50"
              />
            </div>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Jenis Voucher</TableHead>
                <TableHead>Nomor Voucher</TableHead>
                <TableHead>Tanggal Cetak</TableHead>
                <TableHead>Tanggal Pencairan</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Diterima Oleh</TableHead>
                <TableHead>Dicairkan Oleh</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
                <TableEmpty colSpan={7} message="Belum ada data voucher" />
              ) : (
                rows.map((row) => (
                  <TableRow key={row.voucherId}>
                    <TableCell>{row.voucherType}</TableCell>
                    <TableCell className="font-medium">{row.voucherNumber}</TableCell>
                    <TableCell>
                      {formatDisplayDateIndo(row.issuedAt)} - {formatTime(row.issuedAt)}
                    </TableCell>
                    <TableCell>
                      {row.redeemedAt
                        ? `${formatDisplayDateIndo(row.redeemedAt)} - ${formatTime(row.redeemedAt)}`
                        : "-"}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {row.status === "redeemed" ? (
                          <>
                            <div className="w-1.5 h-1.5 rounded-full border-2 border-green-500" />
                            <span className="text-green-500 font-medium text-sm">Terbayar</span>
                          </>
                        ) : (
                          <>
                            <div className="w-1.5 h-1.5 rounded-full border-2 border-gray-500" />
                            <span className="text-gray-500 font-medium text-sm">
                              Belum Terbayar
                            </span>
                          </>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>{row.receivedBy ?? "-"}</TableCell>
                    <TableCell>{row.redeemedBy ?? "-"}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </PageContent>
    </div>
  );
}
