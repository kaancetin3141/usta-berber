import assert from "node:assert/strict";
import test from "node:test";
import { discountedPrice, loyaltyCard } from "./loyalty";

const program = { loyaltyEnabled: true, loyaltyTarget: 3, loyaltyPercent: 50, loyaltySince: "2026-01-01" };
const visit = (date: string, status = "COMPLETED", loyaltyUsed = false) => ({ date, status, loyaltyUsed });

test("damga ve ödül hesabı", () => {
  const three = [visit("2026-01-02"), visit("2026-02-02"), visit("2026-03-02")];
  assert.deepEqual(loyaltyCard(program, three.slice(0, 2)), { target: 3, percent: 50, stamps: 2, rewards: 0 });
  assert.deepEqual(loyaltyCard(program, three), { target: 3, percent: 50, stamps: 0, rewards: 1 });
});

test("iptal, gelmeme ve programdan önceki ziyaret damga kazandırmaz", () => {
  const card = loyaltyCard(program, [
    visit("2025-12-31"),
    visit("2026-01-02", "CANCELLED"),
    visit("2026-01-03", "NO_SHOW"),
    visit("2026-01-04"),
  ]);
  assert.equal(card?.stamps, 1);
});

test("kullanılan ödül düşer, iptal edilirse geri gelir", () => {
  const three = [visit("2026-01-02"), visit("2026-02-02"), visit("2026-03-02")];
  assert.equal(loyaltyCard(program, [...three, visit("2026-04-02", "CONFIRMED", true)])?.rewards, 0);
  assert.equal(loyaltyCard(program, [...three, visit("2026-04-02", "CANCELLED", true)])?.rewards, 1);
  const done = loyaltyCard(program, [...three, visit("2026-04-02", "COMPLETED", true)]);
  assert.deepEqual([done?.stamps, done?.rewards], [0, 0]);
});

test("hedef sonradan yükseltilirse ödül eksiye düşmez; kapalı program kart göstermez", () => {
  const visits = [visit("2026-01-02"), visit("2026-02-02"), visit("2026-03-02"), visit("2026-04-02", "COMPLETED", true)];
  assert.equal(loyaltyCard({ ...program, loyaltyTarget: 10 }, visits)?.rewards, 0);
  assert.equal(loyaltyCard({ ...program, loyaltyEnabled: false }, visits), null);
});

test("indirimli fiyat", () => {
  assert.equal(discountedPrice(350, 50), 175);
  assert.equal(discountedPrice(99.9, 33), 66.93);
  assert.equal(discountedPrice(350, 100), 0);
});
