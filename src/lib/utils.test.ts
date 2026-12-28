import assert from "node:assert/strict";
import test from "node:test";
import { hasStarted, timesOverlap } from "./utils";

test("saat aralıkları", () => {
  const a = { startTime: "10:00", endTime: "11:00" };
  assert.equal(timesOverlap(a, { startTime: "10:30", endTime: "11:30" }), true);
  assert.equal(timesOverlap(a, { startTime: "09:00", endTime: "12:00" }), true);
  assert.equal(timesOverlap(a, { startTime: "11:00", endTime: "11:30" }), false);
});

test("randevu Türkiye saatiyle başlar", () => {
  assert.equal(hasStarted("2026-12-28", "10:00", Date.parse("2026-12-28T06:59:00Z")), false);
  assert.equal(hasStarted("2026-12-28", "10:00", Date.parse("2026-12-28T07:00:00Z")), true);
});
