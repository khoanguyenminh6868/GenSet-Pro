// Giai đoạn 2 lượt 3 (12/12/2026): ô công suất "kW/kVA" phải có kW ≈ 0,8 × kVA (2 % hoặc sai số làm tròn), PRP ≤ ESP; ô bị bỏ
// vào danh sách soát của chốt kiểm. Ca thật p274 "8900/1125" (ảnh "900/1125").
import test from "node:test";
import assert from "node:assert/strict";
import { judge, TEMPLATES, POWER_RATIO_WHY, POWER_ORDER_WHY } from "./ocr-sheets.mjs";
import { gateOf, baselineOf } from "./ocr-sheets-gate.mjs";

const T = TEMPLATES.keypower;
const sheet = (fields) => ({ fields, bad: {}, raw: {} });
const web = { model: "KP-M1125P", prime: "900/1125", standby: "990/1238", hz: "50", engine: "12V2000G25", title: "KP-M1125P 50Hz 900kW MTU Engine 12V2000G25 Diesel Generator" };
const base = { model: ["KP-M1125P"], power: ["900/1125", "990/1238"], hz: ["50"], engine: ["12V2000G25"] };

test("p274: an extra leading digit in the PRP cell (8900/1125) is dropped, not replaced by the web or the other column", () => {
  const j = judge(sheet({ ...base, power: ["8900/1125", "990/1238"] }), web);
  assert.equal(j.reject, undefined);
  assert.deepEqual(j.keep.power, [null, "990/1238"]);
  assert.ok(j.drop.power.startsWith(POWER_RATIO_WHY), j.drop.power);
  // Tờ đọc đúng: giữ cả hai cột.
  assert.deepEqual(judge(sheet(base), web).keep.power, ["900/1125", "990/1238"]);
});

test("kW / kVA check allows the printed rounding of small sets and 2 %, drops sheets that misprint the pair", () => {
  const keepOf = (p, s, w = {}) => judge(sheet({ ...base, power: [p, s] }), { ...web, prime: p, standby: s, ...w }).keep.power;
  // Tờ mốc máy nhỏ in số nguyên (p554 9/11 · 10/12, p81 7/9) và số lẻ (p733 20.4/25.5 · 22.8/28.5): giữ.
  assert.deepEqual(keepOf("9/11", "10/12"), ["9/11", "10/12"]);
  assert.deepEqual(keepOf("7/9", "8/10"), ["7/9", "8/10"]);
  assert.deepEqual(keepOf("20.4/25.5", "22.8/28.5"), ["20.4/25.5", "22.8/28.5"]);
  // Tờ tự ghi sai (p781 "105/100 · 116/110", p101 "220/250"): bỏ, không lấy số web.
  assert.equal(keepOf("105/100", "116/110"), undefined);
  assert.deepEqual(judge(sheet({ ...base, power: ["220/250", "220/275"] }), { ...web, prime: "200/250", standby: "220/275" }).keep.power, [null, "220/275"]);
});

test("PRP larger than ESP drops both columns", () => {
  const j = judge(sheet({ ...base, power: ["990/1238", "900/1125"] }), web);
  assert.equal(j.keep.power, undefined);
  assert.ok(j.drop.power.startsWith(POWER_ORDER_WHY), j.drop.power);
});

test("the checkpoint puts every power cell dropped by these checks in the review list", () => {
  const rec = (id, power) => ({ id, web: { ...web, title: `${web.title}` }, sheet: { bad: {}, raw: {}, boxes: { power: [[1, 1, 1, 2, 2], [1, 1, 1, 2, 2]] }, grid: {} }, judge: judge(sheet({ ...base, power }), web) });
  const ok = rec("p1", ["900/1125", "990/1238"]), bad = rec("p274", ["8900/1125", "990/1238"]);
  // Ca ô bị bỏ mà KHÔNG khác web (tờ và trang cùng ghi sai): không phải eye, vẫn phải vào danh sách soát.
  const both = { ...rec("p9", ["105/100", "116/110"]) }; both.judge = judge(sheet({ ...base, power: ["105/100", "116/110"] }), { ...web, prime: "105/100", standby: "116/110" });
  assert.deepEqual(both.judge.eye, []);
  const g = gateOf([ok, bad, both], T, null, baselineOf([ok], T), "1");
  for (const [id, col] of [["p274", 1], ["p9", 1], ["p9", 2]]) assert.ok(g.review.some((c) => c.id === id && c.key === "power" && c.col === col), `${id} c${col}`);
  assert.ok(g.review.some((c) => c.id === "p9" && /công suất bị bỏ: kW \/ kVA lệch/.test(c.why)));
});
