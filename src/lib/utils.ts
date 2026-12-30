import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** "2026-12-08" -> "8 Aralık 2026, Salı" */
const MONTHS_TR = [
  "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
  "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık",
];
const DAYS_TR = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];

export function formatDateTr(dateStr: string, withDay = true): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(Date.UTC(y, m - 1, d));
  const base = `${d} ${MONTHS_TR[m - 1]} ${y}`;
  return withDay ? `${base}, ${DAYS_TR[dt.getUTCDay()]}` : base;
}

/** "2026-12" -> "Aralık 2026" */
export const formatMonthTr = (month: string) => formatDateTr(`${month}-01`, false).replace(/^1 /, "");

export function formatPriceTRY(value: number): string {
  return new Intl.NumberFormat("tr-TR", {
    style: "currency",
    currency: "TRY",
    maximumFractionDigits: value % 1 === 0 ? 0 : 2,
  }).format(value);
}

export const DAY_NAMES_TR = [
  "Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi",
];

/** Bugünün YYYY-MM-DD değeri (Europe/Istanbul) */
export function todayStr(): string {
  const now = new Date();
  const ist = new Date(now.getTime() + 3 * 60 * 60 * 1000); // UTC+3
  return ist.toISOString().slice(0, 10);
}

export function addDaysStr(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

/** "09:30" -> 570 (dakika) */
export function timeToMinutes(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

/** 570 -> "09:30" */
export function minutesToTime(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** Randevunun başlangıç saati geldi mi? (Europe/Istanbul) */
export function hasStarted(date: string, startTime: string, now = Date.now()): boolean {
  return now >= Date.parse(`${date}T${startTime}:00+03:00`);
}

/** İki saat aralığı ("HH:mm") çakışıyor mu? Uç uca gelenler çakışmaz. */
export function timesOverlap(
  a: { startTime: string; endTime: string },
  b: { startTime: string; endTime: string }
): boolean {
  return a.startTime < b.endTime && b.startTime < a.endTime;
}

export const STATUS_LABELS: Record<string, string> = {
  CONFIRMED: "Onaylandı",
  COMPLETED: "Tamamlandı",
  CANCELLED: "İptal edildi",
  NO_SHOW: "Gelmedi",
};

export const ROLE_LABELS: Record<string, string> = {
  OWNER: "İşletme Sahibi",
  EMPLOYEE: "Berber",
  CUSTOMER: "Müşteri",
};
