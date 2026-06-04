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
  const dd = String(d.getDate()).padStart(2, "0");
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
