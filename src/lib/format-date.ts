// Ziyaretçiye gösterilen tarih: tr-TR, İstanbul saati (conventions.md, Data rules).
const formatter = new Intl.DateTimeFormat("tr-TR", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "Europe/Istanbul",
});

export function formatDateTr(date: Date): string {
  return formatter.format(date);
}
