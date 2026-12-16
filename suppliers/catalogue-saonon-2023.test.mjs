// node --test suppliers/catalogue-saonon-2023.test.mjs — saonon catalogue 2023 bản Nga (20231220145229031; catalogue-tiep-2 C4,
// Khoa 16/12/2026 "theo đề xuất"): đọc lại bằng catalog-text.mjs (-table) → n5009, 4 bảng 50 Hz (SC / S YC / SSM / SYM); 68 bảng
// một dòng chữ -layout cũ (n2001–2078) được dòng mới chứa trọn thì bỏ, 10 bảng dòng tách còn lại; dòng trùng tờ 2019 theo số: 0.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
for (const f of ["conversions.js", "catalog.js"]) await import(pathToFileURL(path.join(ROOT, "..", "web", f)).href);
const C = globalThis.GenbidCatalog;
const { CATALOG_TEXT, readCatalog } = await import("./catalog-text.mjs");
const S = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "saonon.json"), "utf8"));
const SPEC = CATALOG_TEXT.saonon.find((x) => x.file === "20231220145229031");
const text = fs.readFileSync(path.join(ROOT, "sources", "saonon", "5009.md"), "utf8").split("\n--- Toàn bộ chữ của PDF ---\n")[1];
const read = readCatalog(SPEC, text, `Catalog ${SPEC.file}`);
const recs = C.fromSupplier(S).filter((o) => o.n === 5009);

test("saonon 2023: bảng lưu = bộ đọc đọc lại chữ PDF đã lưu (4 bảng, 69 dòng)", () => {
  assert.deepEqual(read.missing, []);
  const t = S.specTables.filter((x) => x.n === 5009);
  assert.deepEqual(t.map((x) => [x.title, x.header, x.rows]), read.tables.map((x) => [x.title, x.header, x.rows]));
  assert.deepEqual(t.map((x) => x.rows.length), [31, 27, 7, 4]);
  assert.ok(S.sources.find((s) => s.n === 5009).url.endsWith("/2023/12/20231220145229031.pdf"));
  assert.deepEqual(S.sources.find((s) => s.n === 5009).quote, t.flatMap((x) => x.rows));
});

test("saonon 2023: bản ghi theo đúng ô (công suất, động cơ, đầu phát, tiêu hao, trần / vỏ, dung tích, xi lanh, dầu; không nước làm mát)", () => {
  const [a] = recs.filter((o) => o.genset === "S30HC" && o.kind === "engine");
  assert.deepEqual([a.model, a.other, a.freq, a.power], ["4B3.9-G2", "S0L2-P", 50, { standby: { kVA: 30, kW: 24 }, prime: { kVA: 27, kW: 22 } }]);
  assert.deepEqual(a.specs.map((x) => [x.key, x.value]), [["fuel", "6.5"], ["dims", "1900*790*1210"], ["weight", "700"], ["disp", "3.9"], ["cyl", "4L"], ["oil", "11"]]);
  assert.deepEqual(a.encSpecs.map((x) => [x.key, x.value]).sort(), [["dims", "2200*1094*1454"], ["weight", "1145"]]);
  // SYM (MTU) in cạnh SSM trên cùng dòng (`parts` 28 ô = 16 + 12)
  const [m] = recs.filter((o) => o.genset === "S3300YM" && o.kind === "engine");
  assert.deepEqual([m.model, m.other, m.power.standby], ["20V4000G63LF", "LVSI804T", { kVA: 3300, kW: 2640 }]);
  assert.deepEqual(m.specs.map((x) => [x.key, x.value]), [["fuel", "600"], ["disp", "95.4"], ["cyl", "16"], ["oil", "340"]]);
  // dòng có chữ trang in cạnh (17 / 18 ô): 16 ô cuối là dòng
  assert.equal(recs.filter((o) => o.kind === "engine" && ["S1375CC", "S1500CC", "S1650CC", "S1750CC", "S1875CC"].includes(o.genset)).length, 5);
  assert.equal(recs.some((o) => (o.specs || []).some((x) => x.key === "coolant")), false);
  assert.equal(recs.filter((o) => o.kind === "engine").length, 69);
  assert.equal(recs.every((o) => o.genset), true);
});

test("saonon 2023: dòng bỏ có lý do (in lỗi, dòng tách, chữ trang)", () => {
  assert.match(read.dropped.find((x) => x.line.startsWith("| S1375SSM | 1375 |")).why, /2266/);
  assert.match(read.dropped.find((x) => x.line.startsWith("| S650CC | 650 | 520")).why, /3 ô/);
  assert.match(read.dropped.find((x) => x.line.startsWith("| S2500SSM | 2500 2000 2250")).why, /13 ô/);
  assert.equal(recs.some((o) => o.genset === "S1375SSM"), false);
});

test("saonon 2023: bảng cũ một dòng chỉ còn 10 bảng dòng tách; productLines không trỏ bảng đã bỏ", () => {
  assert.deepEqual(S.specTables.filter((t) => t.n >= 2001 && t.n <= 2078).map((t) => t.n), [2020, 2021, 2029, 2035, 2036, 2037, 2038, 2039, 2070, 2078]);
  const have = new Set(S.sources.map((s) => s.n));
  assert.equal(S.productLines.filter((p) => (p.src || []).some((n) => !have.has(n))).length, 0);
  assert.equal(S.productLines.filter((p) => (p.src || []).includes(5009)).length, 68);
  for (const n of [2001, 2013, 2068, 2071, 2077]) assert.equal(fs.existsSync(path.join(ROOT, "sources", "saonon", `${n}.md`)), false, n);
});
