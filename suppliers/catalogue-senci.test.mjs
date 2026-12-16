// node --test suppliers/catalogue-senci.test.mjs — senci (catalogue-tiep, 16/12/2026): "SENCI 2025 Industrial Genset catalogue"
// (202504287584) đọc từ chữ đã lưu bằng mục `sections` của catalog-text.mjs (n5001); 12 bảng một ô n2001 (chữ `-layout`, 0 bản ghi)
// bỏ, nguồn n2001 giữ. Trang HAI bảng 50 | 60 Hz (DCEC, YUCHAI, SDEC; catalogue-tiep-2 C5): nửa trái 50 Hz / phải 60 Hz theo ảnh trang.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
for (const f of ["conversions.js", "catalog.js"]) await import(pathToFileURL(path.join(ROOT, "..", "web", f)).href);
const C = globalThis.GenbidCatalog;
const { CATALOG_TEXT, readCatalog } = await import("./catalog-text.mjs");
const S = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "senci.json"), "utf8"));
const spec = CATALOG_TEXT.senci[0];
const text = fs.readFileSync(path.join(ROOT, "sources", "senci", "5001.md"), "utf8").split("\n--- Toàn bộ chữ của PDF ---\n")[1];
const read = () => readCatalog(spec, text, `Catalog ${spec.file}`);
const recs = C.fromSupplier(S);

test("senci: bảng lưu = bộ đọc đọc lại chữ PDF đã lưu; bảng n2001 không còn, nguồn n2001 còn", () => {
  const { tables, missing } = read();
  assert.deepEqual(missing, []);
  // catalog-text bỏ dòng lặp trong một bảng (DCEC trái in lại 16 dòng): bảng lưu = dòng đọc, mỗi dòng một lần
  assert.deepEqual(S.specTables.filter((t) => t.n === 5001).map((t) => [t.title, t.header, t.rows]), tables.map((t) => [t.title, t.header, [...new Set(t.rows)]]));
  // catalogue-tiep-3 a: +28 dòng có nhãn / chữ giới thiệu in trước ô đầu (`strip`): DCEC 50Hz +2, WEICHAI 50Hz +2, PERKINS +7, VOLVO +17
  assert.deepEqual(tables.map((t) => new Set(t.rows).size), [24, 28, 27, 21, 32, 53, 21, 25, 25, 32, 8, 29]);
  // mỗi mục `strip` là một dòng nguyên văn của chữ đã lưu; ô bỏ là chữ trang (không có model), phần còn lại đủ 11 ô
  const lines = new Set(text.split(/\r?\n/).map((l) => l.trim()));
  for (const s of spec.sections) for (const [l, k] of s.strip || []) {
    assert.ok(lines.has(l), l);
    const c = l.replace(/^\|\s*/, "").split(" | ");
    assert.equal(c.length - k, 11, l);
    assert.equal(c.slice(0, k).some((x) => /^SC\d/.test(x)), false, l);
  }
  // không gỡ được thì vẫn bỏ: ô kích thước "40HQ" / "20ft container", SC675WCF thiếu ô xi lanh
  assert.equal(recs.some((o) => ["SC1562WCF", "SC675WCF", "SC1000PF"].includes(o.genset)), false);
  assert.equal(S.specTables.filter((t) => t.n === 2001).length, 0);
  assert.ok(S.sources.find((s) => s.n === 2001) && S.sources.find((s) => s.n === 5001).url === S.sources.find((s) => s.n === 2001).url);
});

test("senci: bản ghi theo đúng ô (model trần, ESP / PRP kW, động cơ, xi lanh, dung tích, kích thước / khối lượng hai bản)", () => {
  const [a] = recs.filter((o) => o.n === 5001 && o.genset === "SC21DCF");
  assert.deepEqual([a.model, a.freq, a.power], ["4B3.9-G11", 50, { standby: { kW: 19 }, prime: { kW: 17 } }]);
  assert.deepEqual(a.specs.map((x) => [x.key, x.value]), [["cyl", "L4"], ["disp", "3.9"], ["dims", "1800*850*1300"], ["weight", "710"]]);
  assert.deepEqual(a.encSpecs.map((x) => [x.key, x.value]).sort(), [["dims", "2000*900*1250"], ["weight", "900"]]);
  assert.ok(recs.some((o) => o.n === 5001 && o.freq === 60 && o.genset === "SC1125WCF") === false); // dòng "40HQ" ở ô kích thước vỏ: bỏ
  assert.equal(recs.filter((o) => o.n === 5001 && !o.genset).length, 0);
  assert.equal(recs.some((o) => o.n === 5001 && /E$/.test(o.model || "") && /^SC\d/.test(o.model)), false);
});

test("senci: dòng tự mâu thuẫn bỏ", () => {
  const d = read().dropped;
  assert.match(d.find((x) => x.line.startsWith("| SC200WCF | SC200WCE | 150 | 160 |")).why, /^ESP 150 không lớn hơn PRP 160/);
  // SDEC 50 Hz in ESP < PRP ở 23 dòng đầu ("SC16SDF | … | 12 | 13"): bỏ như mọi dòng tự mâu thuẫn
  assert.match(d.find((x) => x.line.startsWith("| SC16SDF | SC16SDE | 12 | 13 |")).why, /^ESP 12 không lớn hơn PRP 13/);
  assert.match(d.find((x) => x.line.startsWith("| SC1000YCF | SC1000YCE | 880 | 800 | YC12VTD1350*D32")).why, /20ft container/);
});

test("senci: trang hai bảng 50 | 60 Hz — trái 50 Hz, phải 60 Hz (theo ảnh trang); dòng một bảng thuộc nửa ảnh cho thấy", () => {
  const by = (title) => recs.filter((o) => o.n === 5001 && String(o.title).endsWith(title));
  const dl = by("DCEC trái | phải (trang 05–06) (50Hz)"), dr = by("DCEC trái | phải (trang 05–06) (60Hz)");
  assert.deepEqual([dl.length, dl.every((o) => o.freq === 50), dr.length, dr.every((o) => o.freq === 60)], [21, true, 25, true]);
  const [a] = dr.filter((o) => o.genset === "SC25DCF");
  assert.deepEqual([a.model, a.power, a.specs.map((x) => [x.key, x.value])], ["4B3.9-G11", { standby: { kW: 22 }, prime: { kW: 20 } }, [["cyl", "4"], ["disp", "3.9"], ["dims", "1800*850*1300"], ["weight", "710"]]]);
  // dòng 11 ô giữa trang DCEC (bảng phải không có dòng ở đó) là bảng trái: SC80DCF QSB3.9-G3 50 Hz
  assert.ok(dl.some((o) => o.genset === "SC80DCF" && o.model === "QSB3.9-G3"));
  // YUCHAI: dòng một bảng là bảng phải (60 Hz, 40 dòng cạnh 25), có ô chú thích trước dòng (12 ô)
  const yr = by("YUCHAI trái | phải (trang 09–10) (60Hz)");
  assert.ok(yr.every((o) => o.freq === 60) && yr.some((o) => o.genset === "SC625YCF" && o.model === "YC6TD840*D32"));
  assert.equal(by("YUCHAI trái | phải (trang 09–10) (50Hz)").every((o) => o.freq === 50 && !/\*/.test(o.model)), true);
  assert.deepEqual([by("SDEC trái | phải (trang 15–16) (50Hz)").length, by("SDEC trái | phải (trang 15–16) (60Hz)").length], [8, 29]);
});

test("senci: DCEC 50 Hz trang 05 — 3 cặp cùng model + động cơ in khác số: bỏ cả 6 dòng (soát #1801 C1, Khoa 16/12/2026)", () => {
  const pairs = read().dropped.filter((x) => x.why === "PDF in hai dòng cùng model + động cơ khác số");
  assert.deepEqual(pairs.map((x) => x.line.split(" | ").slice(0, 5).join(" | ")).sort(), [
    "| SC125DCF | SC125DCE | 110 | 100 | QSB5.9-G3", "| SC125DCF | SC125DCE | 110 | 100 | QSB5.9-G31", "| SC125DCF | SC125DCE | 112 | 100 | QSB5.9-G3",
    "| SC125DCF | SC125DCE | 120 | 100 | QSB5.9-G31", "| SC188DCF | SC188DCE | 165 | 150 | QSB6.7-G32", "| SC188DCF | SC188DCE | 165 | 150 | QSB6.7-G32",
  ]);
  const dl = recs.filter((o) => o.n === 5001 && String(o.title).endsWith("DCEC trái | phải (trang 05–06) (50Hz)"));
  for (const [g, m] of [["SC125DCF", "QSB5.9-G3"], ["SC125DCF", "QSB5.9-G31"], ["SC188DCF", "QSB6.7-G32"]]) assert.equal(dl.some((o) => o.genset === g && o.model === m), false, `${g} ${m}`);
  // các dòng còn lại của bảng: mỗi cặp model + động cơ đúng một dòng
  const keys = dl.map((o) => `${o.genset}|${o.model}`);
  assert.equal(new Set(keys).size, keys.length);
});
