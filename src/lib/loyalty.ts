/** Sadakat kartı: her N ziyarette bir, sonraki randevuda yüzde indirim. */

export type LoyaltyProgram = {
  loyaltyEnabled: boolean;
  loyaltyTarget: number;
  loyaltyPercent: number;
  loyaltySince: string | null; // YYYY-MM-DD: bu tarihten önceki ziyaretler sayılmaz
};

type Visit = { date: string; status: string; loyaltyUsed: boolean };

export type LoyaltyCard = {
  target: number;
  percent: number;
  stamps: number; // sıradaki karttaki damga
  rewards: number; // kullanılabilir ödül
};

/** Program kapalıysa null. Ödülle alınan ziyaret damga kazandırmaz; iptal edilen ödül geri gelir. */
export function loyaltyCard(program: LoyaltyProgram | null, visits: Visit[]): LoyaltyCard | null {
  if (!program?.loyaltyEnabled || program.loyaltyTarget < 1) return null;
  const since = program.loyaltySince ?? "";
  const counted = visits.filter((v) => v.date >= since);
  const earned = counted.filter((v) => v.status === "COMPLETED" && !v.loyaltyUsed).length;
  const used = counted.filter((v) => v.loyaltyUsed && v.status !== "CANCELLED").length;
  return {
    target: program.loyaltyTarget,
    percent: program.loyaltyPercent,
    stamps: earned % program.loyaltyTarget,
    rewards: Math.max(0, Math.floor(earned / program.loyaltyTarget) - used),
  };
}

export function discountedPrice(price: number, percent: number): number {
  return Math.round(price * (100 - percent)) / 100;
}
