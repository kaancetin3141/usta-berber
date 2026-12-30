import assert from "node:assert/strict";
import test from "node:test";
import { barberEarnings, pickMonth, rowCommission, shiftMonth } from "./earnings";

const row = (barberId: string, price: number, commissionPercent: number | null, serviceName = "Saç Kesimi") => ({
  barberId, price, commissionPercent, serviceName,
});

test("ciro ve prim ustaya göre toplanır", () => {
  const e = barberEarnings(
    [row("a", 250, 40), row("a", 120.5, 40, "Sakal"), row("b", 100, 50)],
    new Map([["a", 60], ["b", 60]])
  );
  assert.deepEqual([e.get("a")?.count, e.get("a")?.revenue, e.get("a")?.commission], [2, 370.5, 148.2]);
  assert.equal(e.get("b")?.commission, 50);
  assert.deepEqual(e.get("a")?.services.map((s) => s.name), ["Saç Kesimi", "Sakal"]);
});

test("oran sonradan değişse de tamamlanmış randevu eski oranla kalır, oransız eski kayıt güncel oranı alır", () => {
  const e = barberEarnings([row("a", 100, 40), row("a", 100, null), row("a", 100, 0)], new Map([["a", 50]]));
  assert.equal(e.get("a")?.commission, 90);
});

test("dökümdeki satır primleri toplamla kuruşu kuruşuna tutar", () => {
  const rows = [row("a", 99.99, 33), row("a", 33.33, 33), row("a", 0.05, 50), row("a", 210, null)];
  const lines = rows.map((r) => rowCommission(r, 45));
  assert.deepEqual(lines.map((l) => l.percent), [33, 33, 50, 45]);
  const sum = Math.round(lines.reduce((s, l) => s + l.amount, 0) * 100) / 100;
  assert.equal(barberEarnings(rows, new Map([["a", 45]])).get("a")?.commission, sum);
});

test("ay seçimi", () => {
  assert.equal(pickMonth("2026-11", "2026-12-29"), "2026-11");
  for (const bad of [undefined, "2026-13", "abc", "2027-01", ["2026-01"]])
    assert.equal(pickMonth(bad, "2026-12-29"), "2026-12");
  assert.equal(shiftMonth("2026-01", -1), "2025-12");
  assert.equal(shiftMonth("2026-12", 1), "2027-01");
});
