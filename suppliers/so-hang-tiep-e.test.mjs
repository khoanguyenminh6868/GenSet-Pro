// node --test suppliers/so-hang-tiep-e.test.mjs — so-hang-tiep E (điều phối 15/12/2026; soát #1721–#1725 C5): cùng một số của HÃNG do
// hai nguồn của hãng ghi với điều kiện khác nhau → màn in MỘT điều kiện, mỗi chữ một lần (trước: "liên tục (prime), 1800 rpm, 60 Hz,
// công suất net, liên tục (prime), 1800 rpm, công suất net" ở 1104C-44TAG1). Phần NCC giữ từng điều kiện kèm số NCC.
import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(HERE, "..", "web", "spec-std.js")).href);
const S = globalThis.GenbidSpecStd;
const it = (kwm, rating, rpm, cond, ids, extra = {}) => ({ value: { kwm, rating, rpm }, unit: "kW", cond: { rating, rpm, ...cond }, suppliers: ids.length, ids, maker: true, ...extra });

test("1104C-44TAG1: 80 kW prime 1800 rpm của tờ (60 Hz, net) và brochure (net) → một điều kiện, không lặp chữ", () => {
  const f = { power_kwm: [it(80, "prime", 1800, { hz: 60, output: "net" }, ["perkins"]), it(80, "prime", 1800, { output: "net" }, ["perkins"])] };
  const sp = S.makerSplit(f, ["power_kwm", "power_hp"], new Set(["perkins"]));
  const g = S.groupOf("power", sp.mk, String, null, { part: true });
  assert.equal(g.values.length, 1);
  assert.deepEqual(g.values[0].conds.map((c) => c.label), ["liên tục (prime), 1800 rpm, 60 Hz, công suất net"]);
});

test("hai nguồn hãng ghi loại khác nhau cho cùng số (1500 rpm, net ↔ 50 Hz): hợp lại theo thứ tự mức, tốc độ, tần số, gross / net", () => {
  const f = { power_kwm: [it(54, "prime", 1500, { output: "net" }, ["perkins"]), it(54, "prime", null, { hz: 50 }, ["perkins"])] };
  const g = S.groupOf("power", S.makerSplit(f, ["power_kwm"], new Set(["perkins"])).mk, String, null, { part: true });
  assert.deepEqual(g.values[0].conds.map((c) => c.label), ["liên tục (prime), 1500 rpm, 50 Hz, công suất net"]);
});

// Sửa #1742 (soát soat-so-hang-tiep C1): một loại có từ hai giá trị → không gộp, giữ từng điều kiện riêng (không in tích).
test("TAD840GEB 194 kWm: dự phòng 1500 rpm 50 Hz ↔ liên tục 1800 rpm 60 Hz → hai điều kiện riêng, giữ cặp mức ↔ tốc độ", () => {
  const f = { power_kwm: [it(194, "standby", 1500, { hz: 50, output: "net" }, ["volvo"]), it(194, "prime", 1800, { hz: 60, output: "net" }, ["volvo"])] };
  const g = S.groupOf("power", S.makerSplit(f, ["power_kwm"], new Set(["volvo"])).mk, String, null, { part: true });
  assert.equal(g.values.length, 1);
  assert.deepEqual(g.values[0].conds.map((c) => c.label), ["dự phòng (standby), 1500 rpm, 50 Hz, công suất net", "liên tục (prime), 1800 rpm, 60 Hz, công suất net"]);
});

test("cùng số, chỉ một loại hai giá trị (50 Hz ↔ 60 Hz): không gộp, hai điều kiện riêng như main", () => {
  const f = { power_kwm: [it(100, "prime", null, { hz: 50 }, ["h"]), it(100, "prime", null, { hz: 60 }, ["h"])] };
  const g = S.groupOf("power", S.makerSplit(f, ["power_kwm"], new Set(["h"])).mk, String, null, { part: true });
  assert.deepEqual(g.values[0].conds.map((c) => c.label), ["liên tục (prime), 50 Hz", "liên tục (prime), 60 Hz"]);
});

test("phần NCC: mỗi điều kiện vẫn riêng kèm số NCC (không gộp)", () => {
  const f = { power_kwm: [it(80, "prime", 1800, { hz: 60 }, ["a"], { maker: undefined }), it(80, "prime", 1800, {}, ["b"], { maker: undefined })] };
  const sp = S.makerSplit(f, ["power_kwm"], new Set(["perkins"]));
  const g = S.groupOf("power", sp.ncc, String, null, { part: true });
  assert.deepEqual(g.values[0].conds.map((c) => [c.label, c.suppliers]).sort((a, b) => (a[0] < b[0] ? -1 : 1)), [["liên tục (prime), 1800 rpm", 1], ["liên tục (prime), 1800 rpm, 60 Hz", 1]]);
  // Không tách (bản chuẩn đầy đủ, không qua makerSplit): như cũ.
  assert.equal(S.groupOf("power", f).values[0].conds.length, 2);
});
