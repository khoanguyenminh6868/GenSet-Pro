// Giai đoạn 2 lượt 3 (12/12/2026): ô công suất "kW/kVA" phải có kW ≈ 0,8 × kVA (2 % hoặc sai số làm tròn), PRP ≤ ESP; ô bị bỏ
// vào danh sách soát của chốt kiểm. Ca thật p274 "8900/1125" (ảnh "900/1125").
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { judge, keepRows, TEMPLATES, POWER_RATIO_WHY, POWER_ORDER_WHY } from "./ocr-sheets.mjs";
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

test("soát #1533 N2: PRP larger than ESP in kVA only (kW in order, both columns pass the 0.8 check) drops both columns", () => {
  // 910 / 1120: 0,8 × 1120 = 896, lệch 1,6 % < 2 %; kW 900 ≤ 910 nhưng kVA 1125 > 1120.
  const j = judge(sheet({ ...base, power: ["900/1125", "910/1120"] }), web);
  assert.equal(j.keep.power, undefined);
  assert.ok(j.drop.power.startsWith(POWER_ORDER_WHY), j.drop.power);
});

test("soát #1533 N1: when PRP > ESP drops both columns, the checkpoint lists the ESP column too (sheet and page agree, no eye)", () => {
  const w = { ...web, prime: "990/1238", standby: "900/1125" };
  const rec = (id, power, wb = web) => ({ id, web: wb, sheet: { bad: {}, raw: {}, boxes: { power: [[1, 1, 1, 2, 2], [1, 1, 1, 2, 2]] }, grid: {} }, judge: judge(sheet({ ...base, power }), wb) });
  const x = rec("p5", ["990/1238", "900/1125"], w);
  assert.deepEqual(x.judge.eye, []);
  const g = gateOf([rec("p1", ["900/1125", "990/1238"]), x], T, null, baselineOf([rec("p1", ["900/1125", "990/1238"])], T), "1");
  for (const col of [1, 2]) assert.ok(g.review.some((c) => c.id === "p5" && c.key === "power" && c.col === col && /PRP lớn hơn ESP/.test(c.why)), `p5 c${col}`);
});

test("every power cell of an accepted sheet is in the review list (its row image is kept), not those of rejected sheets", () => {
  const rec = (id, power, wb = web) => ({ id, web: wb, sheet: { bad: {}, raw: {}, boxes: { power: [[1, 1, 1, 2, 2], [1, 1, 1, 2, 2]] }, grid: {} }, judge: judge(sheet({ ...base, power }), wb) });
  const a = rec("p1", ["900/1125", "990/1238"]), r = rec("p2", ["900/1125", "990/1238"], { ...web, model: "KP-M1250P" });
  assert.ok(r.judge.reject);
  const g = gateOf([a, r], T, null, baselineOf([a], T), "1");
  for (const col of [1, 2]) assert.ok(g.review.some((c) => c.id === "p1" && c.key === "power" && c.col === col), `p1 c${col}`);
  assert.ok(!g.review.some((c) => c.id === "p2" && c.key === "power" && !/tờ bị loại/.test(c.why)));
});

test("the power row image also holds the column titles row above it (PRP / ESP)", () => {
  const im = { w: 2480, h: 3508, d: new Uint8Array(2480 * 3508).fill(239) }, dir = fs.mkdtempSync(path.join(os.tmpdir(), "keep-"));
  try {
    keepRows({ 1: im }, { boxes: { power: [[1, 1966, 678, 2168, 795], [1, 2172, 678, 2370, 795]], rpm: [[1, 1966, 810, 2370, 925]] }, grid: {} }, T, dir);
    const files = fs.readdirSync(dir).sort(), pitch = Math.round(T.blocks.find((b) => b.rows.some((r) => r.key === "power")).pitch * 3508);
    assert.deepEqual(files.map((f) => f.replace(/-x\d+/, "")), [`power-c1-p1-y${678 - 12 - pitch}.png`, `power-c2-p1-y${678 - 12 - pitch}.png`, "rpm-c1-p1-y798.png"]);
    assert.equal(fs.readFileSync(path.join(dir, files[0])).readUInt32BE(20), 795 + 12 - (678 - 12 - pitch) + 1);
    // `only`: chỉ cắt hàng nêu (workflow ảnh công suất).
    const d2 = path.join(dir, "only");
    keepRows({ 1: im }, { boxes: { power: [[1, 1966, 678, 2168, 795], null], rpm: [[1, 1966, 810, 2370, 925]] }, grid: {} }, T, d2, ["power"]);
    assert.deepEqual(fs.readdirSync(d2).map((f) => f.split("-")[0] + "-" + f.split("-")[1]), ["power-c1"]);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
