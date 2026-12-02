// node --test suppliers/spec-std-power-dot-bien.test.mjs — test giết 3 đột biến lọt mọi test của #1308 (soát #1308, bảng đột biến):
//   M5: bỏ `e.rpm === r` khi bỏ trùng mục `options` của ô cặp "kW / tốc độ";
//   M7: gộp giá trị một nguồn internet với giá trị NCC cùng số (khoá `oneSource` trong `powerOf`);
//   M9: `powerEntries` đọc thêm `cond.hp` của mục kW (HP chỉ được hiện từ mục `power_hp`).
// Hàm thuần của web/spec-std.js; không gọi mạng. Không sửa web/spec-std.js.
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

await import(pathToFileURL(path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "web", "spec-std.js")).href);
const S = globalThis.GenbidSpecStd;

const kw = (kwm, ids, extra = {}) => ({ value: { rating: null, rpm: extra.rpm ?? null, kwm }, unit: "kW", suppliers: ids.length, ids, ...(extra.rest || {}) });
const hp = (n, ids, rpm = null) => ({ value: { rating: null, rpm, hp: n }, unit: "hp", suppliers: ids.length, ids });
const labels = (c) => c.values.map((v) => v.label);

test("M5: ô cặp '11/1500 13/1800' chỉ là bản trùng khi MỌI cặp có mục kWm cùng số VÀ cùng tốc độ", () => {
  const cell = { value: { rating: null, rpm: null, kwm: [11, 1500, 13, 1800] }, unit: "kW", suppliers: 1, ids: ["c"], missing: ["ambiguous", "speed"] };
  // Đủ cặp, đúng tốc độ: ô cả cặp là bản trùng, bỏ khi hiện → màn có hai số.
  const ok = { power_kwm: [cell, kw(11, ["c"], { rpm: 1500 }), kw(13, ["c"], { rpm: 1800 })] };
  assert.equal(S.powerSkipped(ok).length, 0);
  assert.deepEqual(labels(S.powerOf(ok)), ["11 kWm", "13 kWm"]);
  // Cùng số nhưng KHÁC tốc độ (mục riêng ghi 13 @1500, ô cặp ghi 13 @1800): chưa có mục nào cho cặp 13/1800 → không phải bản trùng,
  // model giữ đường cũ cả model (powerOf null) thay vì hiện hai số và làm mất tốc độ 1800.
  const wrongRpm = { power_kwm: [cell, kw(11, ["c"], { rpm: 1500 }), kw(13, ["c"], { rpm: 1500 })] };
  assert.equal(S.powerSkipped(wrongRpm).length, 1, "cặp 13/1800 không có mục kWm @1800");
  assert.equal(S.powerOf(wrongRpm), null);
  // Mục riêng không ghi tốc độ (rpm null) cũng không thay được cặp có tốc độ.
  const noRpm = { power_kwm: [cell, kw(11, ["c"]), kw(13, ["c"])] };
  assert.equal(S.powerSkipped(noRpm).length, 1);
  assert.equal(S.powerOf(noRpm), null);
});

test("M7: giá trị MỘT NGUỒN internet cùng số với giá trị NCC vẫn là dòng riêng (không gộp, không cộng số NCC)", () => {
  const f = { power_kwm: [kw(100, ["a", "b"]), { ...kw(100, []), suppliers: 0, ids: undefined, origin: "one-source" }] };
  const c = S.powerOf(f);
  assert.equal(c.values.length, 2, "hai dòng: NCC và một nguồn");
  const [ncc, one] = c.values;
  assert.equal(ncc.oneSource, false);
  assert.equal(ncc.suppliers, 2, "số NCC không bị cộng thêm giá trị một nguồn");
  assert.equal(one.oneSource, true, "giá trị một nguồn đứng sau, có nhãn");
  // Ca đảo: cùng số, hai nguồn một nguồn (khác ids) vẫn một dòng một nguồn, không lẫn sang dòng NCC.
  const g = S.powerOf({ power_kwm: [{ ...kw(100, []), suppliers: 0, ids: undefined, origin: "one-source" }, kw(100, ["z"])] });
  assert.deepEqual(g.values.map((v) => [v.oneSource, v.suppliers]), [[false, 1], [true, 0]]);
});

test("M9: HP chỉ hiện từ mục power_hp; `cond.hp` của mục kW KHÔNG tự thành một dòng HP", () => {
  // Mục kW mang cond.hp (ô "kW/Hp" của bản chuẩn #1307) nhưng KHÔNG có mục power_hp: màn chỉ có dòng kWm.
  const onlyKw = { power_kwm: [{ ...kw(100, ["a"]), cond: { hp: 134 } }] };
  const c = S.powerOf(onlyKw);
  assert.deepEqual(labels(c), ["100 kWm"], "không có dòng HP từ cond.hp");
  // Có cả mục power_hp của NCC khác: dòng HP chỉ tính NCC ghi ở mục power_hp (không cộng NCC của mục kW).
  const both = { power_kwm: [{ ...kw(100, ["a", "b"]), cond: { hp: 134 } }], power_hp: [hp(134, ["a"])] };
  const d = S.powerOf(both);
  assert.deepEqual(labels(d), ["100 kWm", "134 HP"]);
  const hpVal = d.values.find((v) => v.col === "hp");
  assert.deepEqual(hpVal.ids, ["a"], "HP: chỉ NCC của mục power_hp, không thêm b từ mục kW");
  assert.equal(hpVal.suppliers, 1);
});
