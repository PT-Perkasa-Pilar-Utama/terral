import type { JSX, ReactNode, ThHTMLAttributes, TdHTMLAttributes, ComponentProps } from "react";
import { Loader2, ArrowUpDown, ArrowUp, ArrowDown, Inbox } from "lucide-react";
import Link from "next/link";

export function Table({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}): JSX.Element {
  return (
    <div className={`bg-white shadow-sm border-y border-gray-200 overflow-visible ${className}`}>
      <div className="overflow-x-auto overflow-y-visible">
        <table className="w-full text-left text-sm whitespace-nowrap">{children}</table>
      </div>
    </div>
  );
}

export function TableHeader({ children }: { children: ReactNode }): JSX.Element {
  return (
    <thead className="bg-gray-100 border-b border-gray-200 text-gray-600 font-medium">
      {children}
    </thead>
  );
}

export function TableBody({ children }: { children: ReactNode }): JSX.Element {
  return <tbody>{children}</tbody>;
}

export function TableRow({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}): JSX.Element {
  return (
    <tr
      className={`border-b border-gray-200 last:border-b-0 hover:bg-gray-100 transition-colors ${className}`}
    >
      {children}
    </tr>
  );
}

export function TableHead({
  children,
  className = "",
  ...props
}: ThHTMLAttributes<HTMLTableCellElement>): JSX.Element {
  return (
    <th className={`px-4 py-3 font-medium ${className}`} {...props}>
      {children}
    </th>
  );
}

export function TableSortHead({
  children,
  className = "",
  isActive,
  sortOrder,
  onSort,
  ...props
}: ThHTMLAttributes<HTMLTableCellElement> & {
  isActive?: boolean | undefined;
  sortOrder?: "asc" | "desc" | undefined;
  onSort?: (() => void) | undefined;
}): JSX.Element {
  return (
    <th className={`px-4 py-3 font-medium ${className}`} {...props}>
      <div
        className="flex items-center gap-1 cursor-pointer hover:text-gray-900 transition-colors"
        onClick={onSort}
      >
        {children}
        {!isActive && <ArrowUpDown size={14} className="text-gray-400" />}
        {isActive && sortOrder === "asc" && <ArrowUp size={14} className="text-red-500" />}
        {isActive && sortOrder === "desc" && <ArrowDown size={14} className="text-red-500" />}
      </div>
    </th>
  );
}

export function TableCell({
  children,
  className = "",
  ...props
}: TdHTMLAttributes<HTMLTableCellElement>): JSX.Element {
  return (
    <td className={`px-4 py-3 text-gray-700 ${className}`} {...props}>
      {children}
    </td>
  );
}

export function TableLoading({ colSpan }: { colSpan: number }): JSX.Element {
  return (
    <tr>
      <td colSpan={colSpan} className="p-12 text-center">
        <Loader2 className="animate-spin inline text-gray-400" size={32} />
      </td>
    </tr>
  );
}

export function TableEmpty({
  colSpan,
  message = "Data tidak ditemukan",
  subMessage = "Tidak ada data yang tersedia untuk ditampilkan saat ini.",
}: {
  colSpan: number;
  message?: string;
  subMessage?: string;
}): JSX.Element {
  return (
    <tr>
      <td colSpan={colSpan} className="p-8 text-center">
        <div className="flex flex-col items-center justify-center space-y-1">
          <div className="flex items-center justify-center w-16 h-16 rounded-full bg-gray-50 border border-gray-100">
            <Inbox className="w-12 h-12 text-gray-400" strokeWidth={1.5} />
          </div>
          <div className="text-gray-700 font-medium text-base">{message}</div>
          {subMessage && <div className="text-sm text-gray-500 max-w-sm">{subMessage}</div>}
        </div>
      </td>
    </tr>
  );
}

export function TableLink({ className = "", ...props }: ComponentProps<typeof Link>): JSX.Element {
  return (
    <Link
      className={`text-blue-600 hover:underline hover:text-blue-800 transition-colors font-medium ${className}`}
      {...props}
    />
  );
}
