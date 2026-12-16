// node --test suppliers/catalogue-saonon-2023.test.mjs — saonon catalogue 2023 bản Nga (20231220145229031; catalogue-tiep-2 C4,
// Khoa 16/12/2026 "theo đề xuất"): đọc lại bằng catalog-text.mjs (-table) → n5009, 4 bảng 50 Hz (SC / S YC / SSM / SYM); 68 bảng
// một dòng chữ -layout cũ (n2001–2078) được dòng mới chứa trọn thì bỏ; dòng trùng tờ 2019 theo số: 0. catalogue-tiep-3 b (Khoa 16/12/2026):
// 7 dòng tách ghép bằng `joins` tường minh, 7 bảng cũ của chúng bỏ; còn 3 bảng cũ (S2000CC ô gộp, S1375SSM in lỗi, S2500SSM ô gộp).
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

test("saonon 2023: bảng lưu = bộ đọc đọc lại chữ PDF đã lưu (4 bảng, 76 dòng)", () => {
  assert.deepEqual(read.missing, []);
  const t = S.specTables.filter((x) => x.n === 5009);
  assert.deepEqual(t.map((x) => [x.title, x.header, x.rows]), read.tables.map((x) => [x.title, x.header, x.rows]));
  // SC 31 + 7 dòng tách ghép bằng `joins` tường minh (catalogue-tiep-3 b)
  assert.deepEqual(t.map((x) => x.rows.length), [38, 27, 7, 4]);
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
  assert.equal(recs.filter((o) => o.kind === "engine").length, 76);
  assert.equal(recs.every((o) => o.genset), true);
});

test("saonon 2023: dòng bỏ có lý do (in lỗi, dòng tách, chữ trang)", () => {
  assert.match(read.dropped.find((x) => x.line.startsWith("| S1375SSM | 1375 |")).why, /2266/);
  assert.match(read.dropped.find((x) => x.line.startsWith("| S2500SSM | 2500 2000 2250")).why, /13 ô/);
  // ô gộp trên MỘT dòng (S2000CC "S2000CC 2000"): không có mục `joins`, vẫn bỏ
  assert.match(read.dropped.find((x) => x.line.startsWith("| S2000CC 2000 | 1600")).why, /không có model/);
  assert.equal(recs.some((o) => o.genset === "S1375SSM" || o.genset === "S2000CC"), false);
});

test("saonon 2023: 7 dòng tách ghép bằng `joins` tường minh (catalogue-tiep-3 b): ô \"/\" như in, không đọc ra số", () => {
  const eng = (g) => recs.filter((o) => o.genset === g && o.kind === "engine");
  // "| S650CC | 650 | 520" + "| / | / | 126 | …": chỉ standby (ô prime "/")
  const [a] = eng("S650CC");
  assert.deepEqual([a.model, a.other, a.power], ["KTA19-G8", "S5L1D-E4", { standby: { kVA: 650, kW: 520 } }]);
  assert.deepEqual(a.specs.map((x) => [x.key, x.value]), [["fuel", "126"], ["dims", "3450*1380*1900"], ["weight", "4000"], ["disp", "18.9"], ["cyl", "6L"], ["oil", "50"]]);
  // "| S2750EC | … | 17000" + "| / | / | QSK60-G23 | …": ô kích thước / khối lượng bản cách âm "/" → không có encSpecs
  const [b] = eng("S2750EC");
  assert.deepEqual([b.model, b.other, b.power], ["QSK60-G23", "S7L1D-J4", { standby: { kVA: 2750, kW: 2200 }, prime: { kVA: 2500, kW: 2000 } }]);
  assert.deepEqual(b.encSpecs || [], []);
  // ô gộp "S2500EC 2500" ở dòng ĐẦU của cặp: `row` tách hai ô; 16 ô của dòng ghi = các ô của hai dòng theo thứ tự, ô gộp tách theo dấu cách,
  // bỏ chữ trang in trước (S2250EC)
  const cellsOf = (l) => l.replace(/^\|\s*/, "").split(" | ");
  for (const j of SPEC.joins.filter((x) => x.row)) {
    const c = j.lines.flatMap(cellsOf).flatMap((x) => (/^S\d+EC \d+$/.test(x) ? x.split(" ") : [x]));
    assert.deepEqual(c.slice(c.length - 16), cellsOf(j.row), j.row);
  }
  assert.deepEqual(["S650CC", "S688CC", "S1250CC", "S2250EC", "S2500EC", "S2750EC", "S3000EC"].map((g) => eng(g).length), [1, 1, 1, 1, 1, 1, 1]);
  assert.deepEqual(eng("S2250EC").map((o) => [o.model, o.power.standby]), [["QSK60-G4", { kVA: 2250, kW: 1800 }]]);
});

test("saonon 2023: bảng cũ một dòng chỉ còn 3 bảng (ô gộp / in lỗi); productLines không trỏ bảng đã bỏ", () => {
  assert.deepEqual(S.specTables.filter((t) => t.n >= 2001 && t.n <= 2078).map((t) => t.n), [2035, 2070, 2078]);
  const have = new Set(S.sources.map((s) => s.n));
  assert.equal(S.productLines.filter((p) => (p.src || []).some((n) => !have.has(n))).length, 0);
  assert.equal(S.productLines.filter((p) => (p.src || []).includes(5009)).length, 75);
  for (const n of [2001, 2013, 2020, 2021, 2029, 2036, 2037, 2038, 2039, 2068, 2071, 2077]) assert.equal(fs.existsSync(path.join(ROOT, "sources", "saonon", `${n}.md`)), false, n);
});
