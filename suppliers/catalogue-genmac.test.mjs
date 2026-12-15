// node --test suppliers/catalogue-genmac.test.mjs — genmac (catalogue-5-ncc, 15/12/2026): hai catalogue "Industrial" (50 Hz 01-2026,
// 60 Hz 1-2024) đọc từ chữ đã lưu bằng `pairs` của catalog-text.mjs (mỗi model hai dòng cố định), n5001 / n5002; 97 bảng Tìm NCC
// n2003–2156 cùng URL 50 Hz mà bản mới chứa trọn (cùng tổ máy + động cơ + tần số, mọi số cũ giống) bị thay, 57 bảng còn lại giữ.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
for (const f of ["conversions.js", "catalog.js"]) await import(pathToFileURL(path.join(ROOT, "..", "web", f)).href);
const C = globalThis.GenbidCatalog;
const { CATALOG_TEXT, readCatalog } = await import("./catalog-text.mjs");
const S = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "genmac.json"), "utf8"));
const pdfText = (n) => fs.readFileSync(path.join(ROOT, "sources", "genmac", `${n}.md`), "utf8").split("\n--- Toàn bộ chữ của PDF ---\n")[1];
const FILES = { 5001: "GENMAC_CG50Hz-Industrial", 5002: "GENMAC_CG60Hz-Industrial" };
const recs = C.fromSupplier(S);
const read = (n) => readCatalog(CATALOG_TEXT.genmac.find((x) => x.file === FILES[n]), pdfText(n), `Catalog ${FILES[n]}`);

test("genmac: bảng lưu = bộ đọc đọc lại chữ PDF đã lưu; 97 bảng Tìm NCC cũ bị thay, 57 giữ", () => {
  for (const n of [5001, 5002]) {
    const { tables, missing } = read(n);
    assert.deepEqual(missing, []);
    for (const t of tables) t.rows = [...new Set(t.rows)];
    assert.deepEqual(S.specTables.filter((t) => t.n === n).map((t) => [t.title, t.header, t.rows]), tables.map((t) => [t.title, t.header, t.rows]));
    assert.ok(decodeURIComponent(S.sources.find((s) => s.n === n).url).endsWith(`/${FILES[n]}.pdf`));
  }
  assert.deepEqual([5001, 5002].map((n) => S.specTables.filter((t) => t.n === n).reduce((a, t) => a + t.rows.length, 0)), [232, 140]);
  assert.equal(S.specTables.filter((t) => t.n >= 2003 && t.n < 5000).length, 57);
  // bảng cũ còn lại: không bản ghi nào trùng tổ máy + động cơ + tần số với bản ghi catalogue (bộ đọc mới bỏ dòng đó)
  const key = (o) => [C.keyOf(o.genset || ""), C.keyOf(o.model), o.freq].join("|");
  const neu = new Set(recs.filter((o) => o.n >= 5001).map(key));
  assert.deepEqual(recs.filter((o) => o.n >= 2003 && o.n < 5000 && neu.has(key(o))).map(key), []);
  for (const k of ["productLines", "controllers"]) assert.equal(S[k].filter((p) => (p.src || []).some((n) => n >= 2003 && n < 5000 && !S.sources.some((s) => s.n === n))).length, 0, k);
});

test("genmac: bản ghi theo đúng ô của đúng model (50 Hz LTP / PRP kVA; 60 Hz PRP kW kVA / LTP kW kVA), hãng theo chú thích mã của trang", () => {
  const r = (g) => recs.filter((o) => o.n >= 5001 && o.genset === g);
  const [a] = r("DUPLEX G10PO");
  assert.deepEqual([a.model, a.freq, a.power, a.makes.map((x) => x.name)], ["403A-11G1", 50, { standby: { kVA: 10 }, prime: { kVA: 9 } }, ["Perkins"]]);
  assert.deepEqual(Object.fromEntries(a.specs.map((x) => [x.key, x.value])), { speed: "1500", cyl: "3", weight: "358" });
  const [b] = r("DUPLEX GU17PO");
  assert.deepEqual([b.model, b.freq, b.power], ["403A-15G1", 60, { prime: { kW: 12, kVA: 15 }, standby: { kW: 13, kVA: 17 } }]);
  assert.deepEqual(Object.fromEntries(b.specs.map((x) => [x.key, x.value])), { cyl: "3", weight: "380" });
  // trang Doosan (mở + cách âm, một chú thích "| DS | Motore DOOSAN" dưới cả hai bảng): mã "DSS" ↔ chữ DS
  const t = S.specTables.find((x) => x.n === 5001 && x.rows.some((y) => y.startsWith("| DIAMOND G308DSS |")));
  assert.match(t.title, /: DS Motore DOOSAN \(50Hz\)$/);
});

test("genmac: dòng không đủ chắc bị bỏ, không ghép / không đổi số", () => {
  const a = read(5001), b = read(5002);
  const why = (d, start) => d.dropped.find((x) => x.line.startsWith(start))?.why;
  assert.match(why(a, "| EXTREME G1000PS |"), /dòng model 5 ô \/ không đúng dạng cột/); // "1.125" dấu chấm hàng nghìn
  assert.match(why(b, "| ZEUS RGU1101PO |"), /dòng model 6 ô \/ không đúng dạng cột/); // "1.098" không đọc thành 1,098 kVA
  assert.match(why(a, "| EXPERT | G250VO |"), /dòng model 6 ô/); // model gãy hai ô
  assert.match(why(a, "| PLATINUM G800DSS 860 |"), /dòng model 4 ô/); // model dính số
  assert.match(why(b, "| BETA-GAS GU40GO |"), /dòng model 10 ô/);
  assert.match(why(b, "| ALPHA-AIR GU50DO |"), /không có đủ tiêu đề cột \(\| PRP \| PRP\)/); // chữ tiêu đề "| RP | PRP"
  for (const g of ["EXTREME G1000PS", "ZEUS RGU1101PO", "EXPERT G250VO", "ALPHA-AIR GU50DO"]) assert.equal(recs.filter((o) => o.n >= 5001 && o.genset === g).length, 0, g);
  // chỉ ô có tiêu đề bộ đọc hiểu: không ô "cm3", "l", "h", mã tủ "QFIA-G4500" (không thành bộ điều khiển)
  assert.deepEqual([...new Set(recs.filter((o) => o.n >= 5001).flatMap((o) => o.specs.map((x) => x.key)))].sort(), ["cyl", "speed", "weight"]);
  assert.equal(recs.filter((o) => o.n >= 5001 && o.kind !== "engine").length, 0);
});
