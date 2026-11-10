const JAKARTA_DATE = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Jakarta",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

// The reporting window is anchored on "today"; the spec stamps exports with
// Asia/Jakarta time, so the seed uses the same zone to stay on the same day as BE.
export function jakartaToday(): string {
  return JAKARTA_DATE.format(new Date());
}

export function shiftDate(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function orderDateFor(today: string, daysAgo: number): string {
  return shiftDate(today, -daysAgo);
}

// UI table format (DD-MM-YYYY).
export function formatTableDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-");
  return `${day}-${month}-${year}`;
}
