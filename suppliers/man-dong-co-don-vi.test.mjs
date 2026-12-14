// node --test suppliers/man-dong-co-don-vi.test.mjs — man-dong-co-2 việc 2 (C1, Khoa 14/12/2026 "nguồn sao ghi vậy"): đơn vị công suất
// động cơ hiện đúng như nguồn: kW → "kW", kWm → "kWm", HP → "HP", PS → "PS", không ghi → không thêm. Cờ đơn vị nguồn = `unit` của mục
// bản chuẩn ("kWm" khi ô / nhãn ghi chữ kWm, `kwmWritten`); cùng số khác đơn vị là hai giá trị, mỗi giá trị đúng NCC của nó.
import test from "node:test";
import assert from "node:assert/strict";
import { kwmWritten } from "./spec-standard.mjs";

await import(new URL("../web/spec-std.js", import.meta.url).href);
const S = globalThis.GenbidSpecStd;
const it = (value, ids, extra = {}) => ({ value, suppliers: ids.length, ids, ...extra });
const sp = (label, value) => ({ key: "engPower", label, value });

test("kwmWritten: chỉ khi ô / nhãn ghi CHỮ kWm", () => {
  for (const [l, v] of [["Engine Power (kWm)", "103"], ["kWm @ rpm 50Hz Standby", "1,240 @ 1500"], ["Prime power", "1,097 kWm at 1,500 rpm"], ["Power (kW m)", "88"], ["Output kW(m)", "88"], ["ENGINE (W/FAN) HP/kWm", "100/75"]])
    assert.equal(kwmWritten(sp(l, v)), true, `${l} | ${v}`);
  for (const [l, v] of [["Engine power (kW)", "28"], ["Prime power / Speed (KW/RPM)", "96/1500"], ["Flywheel power (kW)", "88"], ["kW mechanical", "88"], ["Engine power/kw", "1097"], ["Max power", "88 kWe"]])
    assert.equal(kwmWritten(sp(l, v)), false, `${l} | ${v}`);
});

test("powerOf: đơn vị như nguồn; cùng số khác đơn vị = hai giá trị, NCC không cộng lẫn", () => {
  const f = { power_kwm: [it({ rating: null, rpm: 1500, kwm: 970 }, ["a", "b"], { unit: "kW" }), it({ rating: null, rpm: 1500, kwm: 970 }, ["c"], { unit: "kWm" })],
    power_hp: [it({ rating: null, rpm: null, hp: 1300 }, ["d"], { unit: "hp" }), it({ rating: null, rpm: null, hp: 1319 }, ["e"], { unit: "PS" })] };
  const c = S.powerOf(f);
  assert.deepEqual(c.values.map((v) => [v.label, v.suppliers]), [["970 kW", 2], ["970 kWm", 1], ["1300 HP", 1], ["1319 PS", 1]]);
  const fig = S.powerOf({ power_kwm: [it({ rating: null, rpm: null, figure: 507 }, ["x"], { missing: ["unit"] })] });
  assert.equal(fig.values[0].label, "507 (nguồn không ghi đơn vị)", "không ghi đơn vị: không thêm đơn vị");
});
