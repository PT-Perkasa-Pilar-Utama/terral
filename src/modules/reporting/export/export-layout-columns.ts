import { NUM_FMT } from "./export-styles";

// Column model and builders for the export sheet layouts (see export-layouts.ts).
export type QuantityGroup = "loading" | "unloading" | "difference";

export type ColumnLayout = {
  key: string;
  label: string;
  width: number;
  valueType: "number" | "date" | "text";
  numFmt?: string | undefined;
  align?: "left" | "center" | undefined;
  bold?: boolean | undefined;
  sumInTotal: boolean;
  totalNumFmt?: string | undefined;
  group?: QuantityGroup | undefined;
};

export type ReportLayout = {
  sheetName: string;
  title: string;
  companyRow: number;
  titleRow: number;
  firstFilterRow: number;
  companyRowHeight: number;
  titleRowHeight: number;
  // The template sets the company and title rows to middle or bottom alignment
  // depending on the sheet, so each report carries its own pair.
  companyVertical: "middle" | "bottom";
  titleVertical: "middle" | "bottom";
  totalAlign: "left" | "center" | "right";
  // Last column the title is merged across, when narrower than the table.
  titleLastColumn?: number | undefined;
  columns: ColumnLayout[];
};

export const QUANTITY_GROUP_LABELS: Record<QuantityGroup, string> = {
  loading: "QTY LOADING",
  unloading: "QTY UNLOADING",
  difference: "SELISIH LOAD - UNLOAD",
};

export function noColumn(): ColumnLayout {
  return {
    key: "no",
    label: "NO",
    width: 6.83,
    valueType: "number",
    numFmt: NUM_FMT.integer,
    align: "center",
    sumInTotal: false,
  };
}

export function dateColumn(width: number): ColumnLayout {
  return {
    key: "tanggal",
    label: "TANGGAL",
    width,
    valueType: "date",
    numFmt: NUM_FMT.date,
    sumInTotal: false,
  };
}

export function textColumn(
  key: string,
  label: string,
  width: number,
  align?: "left" | "center",
): ColumnLayout {
  return { key, label, width, valueType: "text", align, sumInTotal: false };
}

type NumberColumnOptions = {
  numFmt: string;
  sumInTotal: boolean;
  totalNumFmt?: string;
  bold?: boolean;
  align?: "left";
  group?: QuantityGroup;
};

export function numberColumn(
  key: string,
  label: string,
  width: number,
  options: NumberColumnOptions,
): ColumnLayout {
  return {
    key,
    label,
    width,
    valueType: "number",
    numFmt: options.numFmt,
    sumInTotal: options.sumInTotal,
    totalNumFmt: options.totalNumFmt,
    bold: options.bold,
    align: options.align,
    group: options.group,
  };
}

export function quantity(key: string, label: string, width: number, bold: boolean): ColumnLayout {
  return numberColumn(key, label, width, {
    numFmt: NUM_FMT.quantity,
    sumInTotal: true,
    totalNumFmt: NUM_FMT.quantity,
    bold,
  });
}

export function unitPrice(width: number): ColumnLayout {
  return numberColumn("harsat", "HARSAT", width, { numFmt: NUM_FMT.integer, sumInTotal: false });
}

export function amount(
  key: string,
  label: string,
  width: number,
  totalNumFmt: string,
): ColumnLayout {
  return numberColumn(key, label, width, { numFmt: NUM_FMT.amount, sumInTotal: true, totalNumFmt });
}

export function groupedQuantity(
  key: string,
  label: string,
  width: number,
  group: QuantityGroup,
  bold: boolean,
): ColumnLayout {
  const isDifference = group === "difference";
  return numberColumn(key, label, width, {
    numFmt: isDifference ? NUM_FMT.difference : NUM_FMT.quantity,
    sumInTotal: true,
    totalNumFmt: NUM_FMT.quantity,
    bold,
    group,
  });
}
