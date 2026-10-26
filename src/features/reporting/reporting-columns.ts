// WHY: an empty list means the first response has not arrived yet, so no column is hidden meanwhile.
export function isReportColumnVisible(visibleColumns: string[], key: string): boolean {
  return visibleColumns.length === 0 || visibleColumns.includes(key);
}
