export function formatDate(isoStr: string | null, withDay = true): string {
  if (!isoStr) return "";

  const d = new Date(isoStr);

  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();

  if (!withDay) {
    return `${dd}-${mm}-${yyyy}`;
  }

  const days = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
  const day = days[d.getDay()];

  return `${day}, ${dd}-${mm}-${yyyy}`;
}

export function formatDisplayDateIndo(isoStr: string | null): string {
  if (!isoStr) return "";

  const d = new Date(isoStr);
  const dd = String(d.getDate());
  const months = [
    "Januari",
    "Februari",
    "Maret",
    "April",
    "Mei",
    "Juni",
    "Juli",
    "Agustus",
    "September",
    "Oktober",
    "November",
    "Desember",
  ];
  const mm = months[d.getMonth()];
  const yyyy = d.getFullYear();

  return `${dd} ${mm} ${yyyy}`;
}

export function formatCurrency(amount: number): string {
  return `Rp ${amount.toLocaleString("id-ID")}`;
}

export function truncateUuid(uuid: string, length = 18): string {
  return uuid.slice(0, length).toUpperCase();
}

export function formatTime(isoStr: string | null): string {
  if (!isoStr) return "";
  const d = new Date(isoStr);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export function stripDeletedSuffix(value: string): string;
export function stripDeletedSuffix(value: null): null;
export function stripDeletedSuffix(value: undefined): undefined;
export function stripDeletedSuffix(value: string | null | undefined): string | null | undefined;
export function stripDeletedSuffix(value: string | null | undefined): string | null | undefined {
  if (!value) return value;
  return value.replace(/_d_[a-z0-9]+$/, "");
}
