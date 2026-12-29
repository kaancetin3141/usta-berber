/** Usta kazancı: tamamlanan randevuların cirosu ve prim payı. Saf hesap. */

export type EarningRow = {
  barberId: string;
  serviceName: string;
  price: number;
  /** Randevu tamamlanırken yazılan prim oranı; eski kayıtlarda boş. */
  commissionPercent: number | null;
};

export type BarberEarning = {
  barberId: string;
  count: number;
  revenue: number;
  commission: number;
  services: { name: string; count: number; revenue: number }[];
};

const round = (n: number) => Math.round(n * 100) / 100;

/** Randevunun prim oranı ve tutarı: kayıttaki oran, yoksa ustanın güncel oranı. */
export function rowCommission(
  row: Pick<EarningRow, "price" | "commissionPercent">,
  currentPercent = 0
): { percent: number; amount: number } {
  const percent = row.commissionPercent ?? currentPercent;
  return { percent, amount: round((row.price * percent) / 100) };
}

export function barberEarnings(
  rows: EarningRow[],
  currentPercent: Map<string, number>
): Map<string, BarberEarning> {
  const out = new Map<string, BarberEarning>();
  for (const r of rows) {
    let e = out.get(r.barberId);
    if (!e) {
      e = { barberId: r.barberId, count: 0, revenue: 0, commission: 0, services: [] };
      out.set(r.barberId, e);
    }
    e.count += 1;
    e.revenue = round(e.revenue + r.price);
    e.commission = round(e.commission + rowCommission(r, currentPercent.get(r.barberId)).amount);
    const s = e.services.find((x) => x.name === r.serviceName);
    if (s) {
      s.count += 1;
      s.revenue = round(s.revenue + r.price);
    } else e.services.push({ name: r.serviceName, count: 1, revenue: r.price });
  }
  for (const e of out.values()) e.services.sort((a, b) => b.revenue - a.revenue);
  return out;
}

/** Geçerli bir "YYYY-MM" ise onu, değilse bu ayı döner; gelecek ay açılmaz. */
export function pickMonth(value: unknown, today: string): string {
  const current = today.slice(0, 7);
  return typeof value === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(value) && value <= current
    ? value
    : current;
}

export function shiftMonth(month: string, by: number): string {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + by, 1)).toISOString().slice(0, 7);
}
