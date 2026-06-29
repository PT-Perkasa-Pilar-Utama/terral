"use client";

import type { JSX } from "react";
import { X } from "lucide-react";
import type { WorkOrderDetail } from "@/modules/work-orders/work-orders.schema";
import { formatDisplayDateIndo, formatCurrency, truncateUuid, formatTime } from "@/lib/utils";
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
  issuedAt: string;
  redeemedAt: string | null;
  status: "active" | "invalidated" | "redeemed";
  amount: number;
  receivedBy: string | null;
};

function buildRedemptionRows(wo: WorkOrderDetail): RedemptionRow[] {
  const rows: RedemptionRow[] = [];

  if (wo.primary_voucher) {
    rows.push({
      voucherType: "Voucher UJ",
      voucherId: wo.primary_voucher.id,
      issuedAt: wo.primary_voucher.issued_at,
      redeemedAt: wo.primary_voucher.redeemed_at,
      status: wo.primary_voucher.status,
      amount: wo.travel_allowance_amount,
      receivedBy: wo.primary_voucher.status === "redeemed" ? wo.driver.name : null,
    });
  }

  if (wo.additional_voucher) {
    rows.push({
      voucherType: "Voucher UJ Tambahan",
      voucherId: wo.additional_voucher.id,
      issuedAt: wo.additional_voucher.issued_at,
      redeemedAt: wo.additional_voucher.redeemed_at,
      status: wo.additional_voucher.status,
      amount: wo.additional_voucher.amount,
      receivedBy: wo.additional_voucher.status === "redeemed" ? wo.driver.name : null,
    });
  }

  return rows;
}
type TotalCardColor = "blue" | "green" | "purple";

const TOTAL_CARD_COLORS: Record<TotalCardColor, { bg: string; text: string }> = {
  blue: { bg: "bg-blue-500", text: "text-blue-500" },
  green: { bg: "bg-green-500", text: "text-green-500" },
  purple: { bg: "bg-purple-600", text: "text-purple-600" },
};

function TotalCard({
  label,
  value,
  color,
}: {
  label: string;
  value: string | number;
  color: TotalCardColor;
}): JSX.Element {
  const styles = TOTAL_CARD_COLORS[color];
  return (
    <div className="px-4 sm:px-6 py-4 border-r border-gray-200">
      <div className="flex flex-col">
        <div className="flex items-center gap-2 mb-2">
          <div className={`w-1 h-3 rounded-sm ${styles.bg}`} />
          <span className={`text-sm font-semibold ${styles.text}`}>{label}</span>
        </div>
        <span className="text-2xl font-bold text-gray-800">{value}</span>
      </div>
    </div>
  );
}

export function RedemptionHistoryModal({
  workOrder,
  open,
  onCloseAction,
}: RedemptionHistoryModalProps): JSX.Element | null {
  if (!open) return null;

  const rows = buildRedemptionRows(workOrder);

  const totalVoucher = rows.length;
  const totalRedeemed = rows.filter((r) => r.status === "redeemed").length;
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
              <TotalCard label="Total Voucher" value={totalVoucher} color="blue" />
              <TotalCard label="Total Pencairan" value={totalRedeemed} color="green" />
              <TotalCard
                label="Total Uang Jalan"
                value={formatCurrency(totalAmountRedeemed)}
                color="purple"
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
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
                <TableEmpty colSpan={6} message="Belum ada data voucher" />
              ) : (
                rows.map((row) => (
                  <TableRow key={row.voucherId}>
                    <TableCell>{row.voucherType}</TableCell>
                    <TableCell className="font-medium">VCH-{truncateUuid(row.voucherId)}</TableCell>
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
                            <div className="w-1.5 h-1.5 rounded-full border-2 border-gray-300" />
                            <span className="text-gray-400 font-medium text-sm">
                              Belum Terbayar
                            </span>
                          </>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>{row.receivedBy ?? "-"}</TableCell>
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
