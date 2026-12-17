// Ô "Điện áp" và ô "Loại" tách máy phát chạy dầu / xăng / khí của tab Tổ máy (loc-dien-ap-nhien-lieu, Khoa 17/12/2026; web/to-may.js
// voltOf / voltsOf / voltFacets / typeTags). Dữ liệu THẬT (mọi NCC của suppliers/cn):
//   1. bộ đọc điện áp của to-may.js ra đúng các số mà spec-norm.js `voltage()` (bản chuẩn của chi tiết) đọc, trên MỌI ô điện áp thật;
//   2. số trong ô chọn = số model mà bộ lọc (matches) cho ra, mọi lựa chọn của cả hai ô;
//   3. nhiên liệu: dòng có nhiên liệu ghi xăng / khí không bao giờ vào "chạy dầu", dòng không ghi gì vào "chạy dầu".
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
for (const f of ["conversions.js", "catalog.js", "spec-norm.js", "to-may.js"]) await import(pathToFileURL(path.join(ROOT, "..", "web", f)).href);
const CAT = globalThis.GenbidCatalog, TM = globalThis.GenbidToMay, SN = globalThis.GenbidSpecNorm;
const dir = path.join(ROOT, "cn");
const list = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"))).filter((s) => s && s.status !== "incomplete");
const ROWS = TM.indexOf(CAT.build(list), CAT.gensetKeyOf);
const models = (rs) => new Set(rs.map((r) => r.mid || r.id)).size;
const OK = (v) => (v >= 100 && v <= 1000) || (v >= 3000 && v <= 35000);

test("bộ đọc điện áp = spec-norm.js trên mọi ô thật", () => {
  const seen = new Map();
  for (const r of ROWS) for (const u of r.uses) for (const x of u.specs || []) if (x.key === "voltage") seen.set(`${x.label}\u0000${x.value}`, x);
  assert.ok(seen.size > 200, `chỉ ${seen.size} ô`);
  const bad = [];
  for (const x of seen.values()) {
    const n = SN.normalize(x), k = n.unit === "kV" ? 1000 : 1;
    const want = [...new Set([n.num, ...(n.options || []).flat()].filter((v) => v != null).map((v) => Math.round(v * k)).filter(OK))].sort((a, b) => a - b);
    const wantR = n.range && n.range.every((v) => OK(v * k)) ? [n.range.map((v) => v * k)] : [];
    const got = TM.voltOf(x.label, x.value);
    if (JSON.stringify([got.nums.slice().sort((a, b) => a - b), got.ranges]) !== JSON.stringify([want, wantR])) bad.push([x.value, got, want, wantR]);
  }
  assert.deepEqual(bad, []);
});

test("ca nhỏ của bộ đọc điện áp", () => {
  assert.deepEqual(TM.voltOf("Voltage", "400/230V"), { nums: [400, 230], ranges: [] });
  assert.deepEqual(TM.voltOf("Voltage", "380~415"), { nums: [], ranges: [[380, 415]] });
  assert.deepEqual(TM.voltOf("Voltage", "220V / 50Hz").nums, [220]);
  assert.deepEqual(TM.voltOf("Voltage", "230V - 3 Phase").nums, [230]);
  assert.deepEqual(TM.voltOf("Voltage", "10.5kV").nums, [10500]);
  assert.deepEqual(TM.voltOf("Voltage", "1500RPM").nums, []);
  assert.deepEqual(TM.voltOf("Voltage", "400-230V"), { nums: [], ranges: [] });
  assert.equal(TM.voltText(400), "400 V");
  assert.equal(TM.voltText(10500), "10,5 kV");
});

test("ô Điện áp: số trong ô = số model bộ lọc cho ra", () => {
  const fc = TM.facetsOf(ROWS).volts;
  assert.equal(fc.at(-1)[0], TM.NO_VOLT);
  const lv = fc.slice(0, -1).map(([k]) => Number(k));
  assert.deepEqual(lv, lv.slice().sort((a, b) => a - b));
  for (const v of [220, 230, 380, 400, 415, 440, 480]) assert.ok(lv.includes(v), `thiếu ${v} V`);
  for (const [k, n] of fc) assert.equal(models(ROWS.filter((r) => TM.matches(r, { volt: k }))), n, `điện áp ${k}`);
  // Dải "380~415" khớp 400 V.
  const rg = ROWS.find((r) => r.uses.some((u) => (u.specs || []).some((x) => x.key === "voltage" && String(x.value).trim() === "380~415")));
  assert.ok(rg && TM.matches(rg, { volt: "400" }));
  console.log(`điện áp: ${models(ROWS) - fc.at(-1)[1]} / ${models(ROWS)} model có ghi; ${lv.length} mức`);
});

test("ô Loại: máy phát chạy dầu / xăng / khí theo nhiên liệu trang ghi, tàu riêng", () => {
  const fc = TM.facetsOf(ROWS).types;
  assert.deepEqual(fc.map(([k]) => k), ["diesel", "gasoline", "gas", "marine"]);
  for (const [k, n] of fc) assert.equal(models(ROWS.filter((r) => TM.matches(r, { use: k }))), n, `loại ${k}`);
  const fuelsOf = (r) => new Set(r.uses.filter((u) => u.use !== "marine").map((u) => u.fuel).filter(Boolean));
  let none = 0, wrote = 0;
  for (const r of ROWS) {
    if (!TM.useTags(r).includes("generator")) { assert.deepEqual(TM.typeTags(r), ["marine"]); continue; }
    const f = fuelsOf(r), t = TM.typeTags(r);
    if (!f.size) { none++; assert.ok(t.includes("diesel")); continue; }
    wrote++;
    if (f.has("gasoline") || f.has("dual")) assert.ok(t.includes("gasoline"));
    if (!f.has("diesel")) assert.ok(!t.includes("diesel"), r.id);
  }
  assert.ok(fc[1][1] > 0 && fc[2][1] > 0);
  // Bộ lọc "generator" cũ vẫn chạy như useTags.
  assert.equal(models(ROWS.filter((r) => TM.matches(r, { use: "generator" }))), TM.facetsOf(ROWS).uses[0][1]);
  console.log(`loại: ${fc.map(([k, n]) => `${k} ${n}`).join(", ")}; dòng máy phát không ghi nhiên liệu ${none}, có ghi ${wrote}`);
});
