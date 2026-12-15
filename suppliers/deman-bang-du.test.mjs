// node --test suppliers/deman-bang-du.test.mjs — deman-power (deman-bang-du, Khoa duyệt 14/12/2026): 456 bảng Tìm NCC một dòng
// n2002–2457 của 3 PDF dải công suất THAY bằng bảng đọc đủ cột từ chính 3 PDF đó (catalog-text.mjs, n5001–5003), cộng các dòng chỉ có
// ở 7 PDF theo hãng động cơ (n5004 Perkins: 3 dòng). Đọc tệp nguồn thật (phần "Toàn bộ chữ của PDF").
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
for (const f of ["conversions.js", "catalog.js"]) await import(pathToFileURL(path.join(ROOT, "..", "web", f)).href);
const C = globalThis.GenbidCatalog;
const { CATALOG_TEXT, readCatalog, afterRows, keepRows } = await import("./catalog-text.mjs");
const S = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "deman-power.json"), "utf8"));
const SPECS = CATALOG_TEXT["deman-power"];
const pdfText = (n) => fs.readFileSync(path.join(ROOT, "sources", "deman-power", `${n}.md`), "utf8").split("\n--- Toàn bộ chữ của PDF ---\n")[1];
const nOf = (file) => S.sources.find((s) => decodeURIComponent(s.url).endsWith(`/${file}.pdf`))?.n;
const BANDS = ["30kW-200kW", "200kW-600kW", "600kW-3000kW"];
const recs = C.fromSupplier(S);

test("deman: bảng lưu = bộ đọc đọc lại chữ PDF đã lưu (3 PDF dải + Perkins), mỗi PDF một nguồn, bảng cũ n2002–4999 không còn", () => {
  assert.deepEqual(S.sources.filter((s) => s.n >= 2002 && s.n < 5000), []);
  assert.deepEqual(S.specTables.filter((t) => t.n >= 2002 && t.n < 5000), []);
  assert.deepEqual(BANDS.map(nOf), [5001, 5002, 5003]);
  assert.equal(nOf("Perkins Generator Set"), 5004);
  const earlier = [];
  for (const file of [...BANDS, "Perkins Generator Set"]) {
    const spec = SPECS.find((x) => x.file === file), n = nOf(file);
    const { tables, dropped, missing } = readCatalog(spec, pdfText(n), `Catalog ${file}`);
    assert.deepEqual(missing, [], file);
    if (spec.after) afterRows(tables, earlier, dropped, []);
    for (const t of tables) t.rows = [...new Set(t.rows)];
    const kept = tables.filter((t) => t.rows.length);
    const stored = S.specTables.filter((t) => t.n === n);
    assert.deepEqual(stored.map((t) => [t.title, t.header, t.rows]), kept.map((t) => [t.title, t.header, t.rows]), file);
    keepRows(kept, earlier);
  }
  // (+1 / +6 / +2: 9 dòng tách ghép theo `joins`, sua-nho-1412-b Khoa duyệt 14/12/2026; test sua-nho-1412-b.test.mjs)
  assert.deepEqual([5001, 5002, 5003, 5004].map((n) => S.specTables.filter((t) => t.n === n).reduce((a, t) => a + t.rows.length, 0)), [171, 212, 145, 3]);
  // productLines của bảng cũ trỏ lại n mới cùng URL
  assert.equal(S.productLines.filter((p) => (p.src || []).some((n) => n >= 2002 && n < 5000)).length, 0);
  assert.equal(S.productLines.filter((p) => (p.src || []).some((n) => n >= 5001)).length, 456);
});

test("deman: bản ghi đủ cột (standby / prime theo tiêu đề cột, xi lanh, hãng của tên trang, tần số của mục)", () => {
  const r = (g, m, f) => recs.filter((o) => o.genset === g && o.kind === "engine" && o.model === m && (f === undefined || o.freq === f));
  const [a] = r("DM41C", "QSB3.9-G33", 50);
  assert.deepEqual(a.power, { standby: { kVA: 41, kW: 33 }, prime: { kVA: 38, kW: 30 } });
  assert.deepEqual(a.makes.map((x) => x.name), ["Cummins"]);
  assert.deepEqual(a.specs.map((x) => [x.key, x.value]), [["cyl", "4"]]);
  // Deutz: "Prime Power (kVA/kW)" hai ô số trần; trang không ghi tần số → không có tần số
  const [d] = r("DM-30GF", "D226B-3D");
  assert.equal(d.freq, null);
  assert.deepEqual(d.power, { prime: { kVA: 37.5, kW: 30 } });
  assert.deepEqual(Object.fromEntries(d.specs.map((x) => [x.key, x.value])), { cyl: "3", bore: "105/120", fuel: "13.6", dims: "1620×780×1200", weight: "780" });
  // Deutz WP4D / WP6D (mã Weichai): bỏ hãng "tên trang" như bảng cũ (DEMAN_BANG_DU)
  assert.deepEqual(r("DM-50GF", "WP4D66E200")[0].makes, []);
  // Ricardo: "Prime Power" không đơn vị → không đọc công suất; hình học đọc như in
  const [k] = r("DM30GF", "K4100D5/30.1");
  assert.equal(k.power, null);
  assert.deepEqual(Object.fromEntries(k.specs.map((x) => [x.key, x.value])).disp, "3.6");
  // Volvo 60Hz (Tier 3): cột "Alternator Model" → bản ghi đầu phát
  assert.ok(recs.some((o) => o.kind === "alternator" && o.model === "SLG274K" && o.genset === "DM313V" && o.freq === 60));
  // Perkins: 3 dòng chỉ có ở PDF hãng
  assert.deepEqual(recs.filter((o) => o.n === 5004).map((o) => o.genset), ["DM17PE", "DM27PE", "DM36PE"]);
});

test("deman: dòng tách hai dòng / ô sai dạng / số trong model lệch / mảnh '0' bị bỏ và liệt kê, không ghép", () => {
  // Luật chung không đổi: không có mục `joins` (sua-nho-1412-b ghép đúng 9 cặp tường minh) thì dòng tách vẫn bị bỏ.
  const spec = { ...SPECS.find((x) => x.file === "30kW-200kW"), joins: [] };
  const { tables, dropped } = readCatalog(spec, pdfText(5001), "x");
  assert.equal(dropped.find((x) => x.line === "| DM250C | 250kVA | 200kW")?.why, "3 ô, tiêu đề 7 cột");
  assert.ok(!tables.some((t) => t.rows.some((r) => r.includes("6CTAA8.3-G9"))));
  const b = readCatalog(SPECS.find((x) => x.file === "200kW-600kW"), pdfText(5002), "x").dropped;
  assert.match(b.find((x) => x.line.startsWith("| DM388C | 388VA"))?.why, /^ô không đúng dạng cột: 2 "388VA"/);
  assert.match(b.find((x) => x.line.startsWith("| DM650V | 550kVA | 550kW"))?.why, /^số trong model DM650V không khớp/);
  // "Yuchai Generator Set": "| … | YC12VTD1350-D3 | 12" + "| Contact | us" + "0" (PDF dải in "YC12VTD1350-D30")
  const y = SPECS.find((x) => x.file === "Yuchai Generator Set"), s0 = y.sections[0];
  const text = [...s0.head, "| DM1100YC | 1100kVA | 880kW | 1000kVA | 800kW | YC12VTD1350-D3 | 12", "| Contact | us", "0",
    "| DM1250YC | 1250kVA | 1000kW | 1125kVA | 900kW | YC12VC1520-D31 | 12", "| Contact | us", "1", "Deman Power"].join("\n");
  const r = readCatalog({ ...y, sections: [s0] }, text, "x");
  assert.deepEqual(r.tables[0].rows, ["| DM1250YC | 1250kVA | 1000kW | 1125kVA | 900kW | YC12VC1520-D31 | 12"]);
  assert.match(r.dropped[0].why, /^mảnh "0" của dòng tách/);
});

test("deman: PDF hãng — cùng model + mã + tần số đã có ở PDF dải thì bỏ; số khác thì liệt kê, không chọn", () => {
  const earlier = [];
  keepRows([{ title: "a", file: "30kW-200kW", freq: 50, rows: ["| DM41C | 41kVA | 33kW | 38kVA | 30kW | QSB3.9-G33 | 4"] }], earlier);
  const t = [{ title: "b", file: "Cummins Generator Set", freq: 50, rows: ["| DM41C | 41kVA | 33kW | 38kVA | 30kW | QSB3.9-G33 | 4", "| DM41C | 41kVA | 33kW | 37kVA | 30kW | QSB3.9-G33 | 4"] },
    { title: "c", file: "Cummins Generator Set", freq: 60, rows: ["| DM41C | 41kVA | 33kW | 38kVA | 30kW | QSB3.9-G33 | 4"] }];
  const dropped = [], differ = [];
  afterRows(t, earlier, dropped, differ);
  assert.deepEqual(t.map((x) => x.rows.length), [0, 1]); // 60 Hz: tần số khác, giữ
  assert.equal(differ.length, 1);
  assert.deepEqual(differ[0].diff, ['ô 4: "38kVA" (30kW-200kW) ↔ "37kVA"']);
});
