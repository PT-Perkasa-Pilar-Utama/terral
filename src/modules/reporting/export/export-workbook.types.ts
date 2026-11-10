import type { ReportLayout } from "./export-layout-columns";

export type ExportCellValue = string | number | null;
export type ExportRow = Record<string, ExportCellValue>;
export type FilterLine = { label: string; value: string };

export type ReportWorkbookInput = {
  layout: ReportLayout;
  visibleColumns: string[];
  filterLines: FilterLine[];
  rows: ExportRow[];
};
