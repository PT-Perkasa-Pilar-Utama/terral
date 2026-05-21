/**
 * Escapes special HTML characters in a string so it is safe to interpolate
 * into a raw HTML template. Prevents XSS when DB-sourced or user-supplied
 * values are embedded directly in server-rendered HTML responses.
 *
 * Replaces: & < > " '
 */
export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#x27;");
}
