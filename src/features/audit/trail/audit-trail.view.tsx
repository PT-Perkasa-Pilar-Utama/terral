import type { JSX } from "react";
import { ArrowUpDown, Calendar, Download, Search } from "lucide-react";
import type { AuditTrailViewProps } from "./audit-trail.model";
import Button from "@/components/button";
import Pagination from "@/components/work-order-list/pagination";

const formatTimestamp = (iso: string): string => {
  const date = new Date(iso);
  if (isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const SortableHeader = ({ label, onClick }: { label: string; onClick: () => void }) => (
  <th
    className="px-4 py-3 cursor-pointer hover:bg-gray-100 whitespace-nowrap font-semibold text-gray-600 group"
    onClick={onClick}
  >
    <div className="flex items-center gap-1.5">
      {label}
      <ArrowUpDown className="w-3 h-3 text-gray-400 group-hover:text-gray-700 transition-colors" />
    </div>
  </th>
);

export function AuditTrailView({
  logs,
  isLoading,
  isExporting,
  error,
  exportError,
  filters,
  meta,
  onFilterChange,
  onExportExcel,
  onSort,
  onPageChange,
  onLimitChange,
}: AuditTrailViewProps): JSX.Element {
  const renderTableBody = () => {
    if (isLoading) {
      return (
        <tr>
          <td colSpan={9} className="px-6 py-8 text-center text-gray-500">
            Memuat data audit...
          </td>
        </tr>
      );
    }

    if (error !== null) {
      return (
        <tr>
          <td colSpan={9} className="px-6 py-8 text-center text-red-500">
            {error}
          </td>
        </tr>
      );
    }

    if (logs.length === 0) {
      return (
        <tr>
          <td colSpan={9} className="px-6 py-8 text-center text-gray-500">
            Data audit tidak ditemukan
          </td>
        </tr>
      );
    }

    return logs.map((log) => (
      <tr
        key={log.id}
        className="bg-white border-b border-gray-100 hover:bg-gray-50 transition-colors"
      >
        <td className="px-4 py-3">{log.module}</td>
        <td className="px-4 py-3">{log.action}</td>
        <td className="px-4 py-3 font-mono text-xs">{log.record_label}</td>
        <td className="px-4 py-3">{log.field_label}</td>
        <td className="px-4 py-3">{log.old_value}</td>
        <td className="px-4 py-3">{log.new_value}</td>
        <td className="px-4 py-3">{log.user.name}</td>
        <td className="px-4 py-3 whitespace-nowrap">{formatTimestamp(log.created_at)}</td>
        <td className="px-4 py-3 font-mono text-xs text-gray-500">{log.ip_address}</td>
      </tr>
    ));
  };

  // Helper function untuk menghindari aturan no-nested-ternary dari oxlint
  const getDisplayTotalCount = (): number => {
    if (!meta) return 0;
    if (meta.total > 0) {
      return meta.total;
    }
    if (logs.length === meta.limit) {
      return meta.page * meta.limit + 1;
    }
    return (meta.page - 1) * meta.limit + logs.length;
  };

  return (
    <div className="bg-white min-h-screen">
      {/* Header Title */}
      <div className="px-6 py-4 border-b border-gray-200">
        <h1 className="text-xl font-bold text-red-600 uppercase tracking-wide">AUDIT TRAIL</h1>
      </div>

      <div className="px-6 py-4 space-y-4">
        {/* Description */}
        <p className="text-sm text-gray-500">
          Lacak riwayat perubahan data di seluruh sistem. Lihat siapa yang mengubah record, kapan
          perubahan terjadi, dan informasi apa saja yang diperbarui.
        </p>

        {/* Filter Bar */}
        <div className="flex items-stretch border border-gray-300 text-sm">
          {/* Module Filter (Dihide menggunakan komentar JSX agar tetap tersimpan) */}
          {/* <div className="relative border-r border-gray-300 w-44 shrink-0">
            <select
              className="w-full h-full px-3 py-2.5 appearance-none bg-transparent outline-none cursor-pointer text-gray-700 text-sm"
              value={filters.module}
              onChange={(e) => onFilterChange("module", e.target.value)}
            >
              <option value="">Semua Modul</option>
              <option value="work_orders">SPK</option>
              <option value="master_data">Master Data</option>
              <option value="auth">Auth</option>
              <option value="storage">Storage</option>
              <option value="documents">Dokumen</option>
            </select>
            <ChevronDown className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div> 
          */}

          {/* Action Filter (Dihide menggunakan komentar JSX agar tetap tersimpan) */}
          {/* <div className="relative border-r border-gray-300 w-44 shrink-0">
            <select
              className="w-full h-full px-3 py-2.5 appearance-none bg-transparent outline-none cursor-pointer text-gray-700 text-sm"
              value={filters.action}
              onChange={(e) => onFilterChange("action", e.target.value)}
            >
              <option value="">Semua Aksi</option>
              <option value="create">Buat</option>
              <option value="update">Ubah</option>
              <option value="delete">Hapus</option>
              <option value="submit">Kirim</option>
              <option value="process">Proses</option>
              <option value="reprint_voucher">Cetak Ulang Voucher</option>
              <option value="redeem_voucher">Tukar Voucher</option>
              <option value="add_additional_allowance">Tambah Tunjangan</option>
              <option value="audit_export">Ekspor Audit</option>
              <option value="import">Impor</option>
            </select>
            <ChevronDown className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div> 
          */}

          {/* Record ID Filter */}
          <div className="flex items-center gap-2 px-3 py-2.5 border-r border-gray-300 w-52 shrink-0">
            <Search className="w-4 h-4 text-gray-400 shrink-0" />
            <input
              type="text"
              className="w-full outline-none bg-transparent text-sm placeholder-gray-400 text-gray-700"
              placeholder="Record ID"
              value={filters.record_id}
              onChange={(e) => onFilterChange("record_id", e.target.value)}
            />
          </div>

          {/* Date Range Filter */}
          <div className="flex items-center gap-2 px-3 py-2.5 border-r border-gray-300 min-w-[320px] shrink-0">
            <Calendar className="w-4 h-4 text-gray-400 shrink-0" />
            <input
              type="date"
              className="outline-none bg-transparent text-sm text-gray-700"
              value={filters.date_from}
              onChange={(e) => onFilterChange("date_from", e.target.value)}
            />
            <span className="text-gray-400 text-xs">–</span>
            <input
              type="date"
              className="outline-none bg-transparent text-sm text-gray-700"
              value={filters.date_to}
              onChange={(e) => onFilterChange("date_to", e.target.value)}
            />
          </div>

          {/* Empty Space Filler */}
          <div className="flex-1" />

          {/* Export Button using Shared Component */}
          <div className="flex flex-col items-end justify-center px-4 py-2 border-l border-gray-200 gap-1">
            <Button type="button" variant="primary" onClick={onExportExcel} disabled={isExporting}>
              <Download className="w-4 h-4" />
              {isExporting ? "Mengekspor..." : "Ekspor Excel"}
            </Button>
            {exportError !== null && <p className="text-xs text-red-500">{exportError}</p>}
          </div>
        </div>

        {/* Sortable Table */}
        <div className="overflow-x-auto border-t border-gray-200">
          <table className="w-full text-sm text-left text-gray-700">
            <thead className="text-xs bg-gray-50 border-b border-gray-200">
              <tr>
                <SortableHeader label="Module" onClick={() => onSort("module")} />
                <SortableHeader label="Action" onClick={() => onSort("action")} />
                <SortableHeader label="Record ID" onClick={() => onSort("record_label")} />
                <SortableHeader label="Field" onClick={() => onSort("field_label")} />
                <SortableHeader label="Old Value" onClick={() => onSort("old_value")} />
                <SortableHeader label="New Value" onClick={() => onSort("new_value")} />
                <SortableHeader label="User" onClick={() => onSort("user.name")} />
                <SortableHeader label="Timestamp" onClick={() => onSort("created_at")} />
                <SortableHeader label="IP Address" onClick={() => onSort("ip_address")} />
              </tr>
            </thead>
            <tbody>{renderTableBody()}</tbody>
          </table>
        </div>

        {/* Pagination Wrapper */}
        {meta && logs.length > 0 && (
          <div className="pb-4 pt-4 border-t border-gray-200">
            <Pagination
              page={meta.page}
              limit={meta.limit}
              totalCount={getDisplayTotalCount()}
              onPageChange={onPageChange}
              onLimitChange={onLimitChange}
            />
          </div>
        )}
      </div>
    </div>
  );
}
