import type { Alignment, Borders, Fill, Font } from "exceljs";

// Visual tokens lifted from the client's "LAPORAN PROGRAM" workbook. Theme
// colors are resolved to ARGB so the output does not depend on the theme
// ExcelJS embeds: dk2 = 1F497D, accent2 lighter 80% = F2DCDB, accent1
// darker 25% = 366092.
const TEXT_COLOR_ARGB = "FF1F497D";
const HEADER_FILL_ARGB = "FFF2DCDB";
const DIFFERENCE_TEXT_ARGB = "FF366092";

const BODY_FONT_NAME = "Arial";
const COMPANY_FONT_NAME = "Complex";
const COMPANY_FONT_SIZE = 24;
const TITLE_FONT_SIZE = 20;
const FILTER_FONT_SIZE = 16;
const TABLE_FONT_SIZE = 14;

export const COMPANY_NAME = "PT. BANGUN DJAJA SENTOSA";
export const TOTAL_LABEL = "TOTAL";
export const FILTER_SEPARATOR = ":";
export const EMPTY_VALUE = "-";

export const SHEET_ZOOM_SCALE = 70;

export const ROW_HEIGHT = {
  filter: 17.25,
  groupHeader: 17.25,
  header: 25,
  data: 24,
  total: 17.25,
} as const;

// Number formats copied verbatim from the template cells.
export const NUM_FMT = {
  date: "[$-409]d-mmm-yy;@",
  integer: '_(* #,##0_);_(* (#,##0);_(* "-"??_);_(@_)',
  amount: '_(* #,##0_);_(* (#,##0);_(* "-"_);_(@_)',
  // Quantities and their differences show 3 decimals, like the on-screen tables (toFixed(3)).
  quantity: '_(* #,##0.000_);_(* (#,##0.000);_(* "-"_);_(@_)',
  difference: '_(* #,##0.000_);_(* (#,##0.000);_(* "-"??_);_(@_)',
  // Sale-material DPP, PPN and TOTAL totals keep the template's 2-decimal style.
  decimalAmount: '_(* #,##0.00_);_(* (#,##0.00);_(* "-"_);_(@_)',
  plainAmount: "#,##0",
  text: "@",
} as const;

export const HEADER_FILL: Fill = {
  type: "pattern",
  pattern: "solid",
  fgColor: { argb: HEADER_FILL_ARGB },
};

export const COMPANY_FONT: Partial<Font> = {
  name: COMPANY_FONT_NAME,
  size: COMPANY_FONT_SIZE,
  bold: true,
  color: { argb: TEXT_COLOR_ARGB },
};

export const TITLE_FONT: Partial<Font> = {
  name: BODY_FONT_NAME,
  size: TITLE_FONT_SIZE,
  bold: true,
  color: { argb: TEXT_COLOR_ARGB },
};

export const FILTER_FONT: Partial<Font> = {
  name: BODY_FONT_NAME,
  size: FILTER_FONT_SIZE,
  bold: true,
  color: { argb: TEXT_COLOR_ARGB },
};

export const FILTER_SEPARATOR_FONT: Partial<Font> = {
  name: BODY_FONT_NAME,
  size: FILTER_FONT_SIZE,
  bold: true,
  underline: true,
};

export const HEADER_FONT: Partial<Font> = {
  name: BODY_FONT_NAME,
  size: TABLE_FONT_SIZE,
  bold: true,
};

export function bodyFont(bold: boolean): Partial<Font> {
  return {
    name: BODY_FONT_NAME,
    size: TABLE_FONT_SIZE,
    bold,
    color: { argb: TEXT_COLOR_ARGB },
  };
}

export function differenceFont(bold: boolean): Partial<Font> {
  return {
    name: BODY_FONT_NAME,
    size: TABLE_FONT_SIZE,
    bold,
    color: { argb: DIFFERENCE_TEXT_ARGB },
  };
}

export const HEADER_BORDER: Partial<Borders> = {
  left: { style: "hair" },
  right: { style: "hair" },
  top: { style: "thin" },
  bottom: { style: "hair" },
};

// The template draws only left/bottom on the QTY group row; a full frame with
// a thin top line was requested so the group block reads as a box.
export const GROUP_HEADER_BORDER: Partial<Borders> = {
  left: { style: "hair" },
  right: { style: "hair" },
  top: { style: "thin" },
  bottom: { style: "thin" },
};

export const BODY_BORDER: Partial<Borders> = {
  left: { style: "hair" },
  right: { style: "hair" },
  top: { style: "hair" },
  bottom: { style: "hair" },
};

export const TOTAL_BORDER: Partial<Borders> = {
  left: { style: "hair" },
  right: { style: "hair" },
  top: { style: "hair" },
  bottom: { style: "thin" },
};

export const HEADER_ALIGNMENT: Partial<Alignment> = {
  horizontal: "center",
  vertical: "middle",
  wrapText: true,
};
