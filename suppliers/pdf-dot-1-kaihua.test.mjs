// node --test suppliers/pdf-dot-1-kaihua.test.mjs — PDF đợt 1 (Khoa 12/12/2026, điều phối): tờ PDF một tổ máy của kaihua-genset,
// hai mẫu (SHEET_FORMATS "kaihuaHC": "GENERATOR SET ∣TECHNICAL SHEETS" HC-…; "kaihuaKH": "DIESEL GENERATOR / DATA SHEET /
// Powered By Cummins" KH-…). Dòng lấy từ bảng tờ đã lưu trong cn/kaihua-genset.json (chữ xpdf -table + pdfText, nguyên văn).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const S = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "kaihua-genset.json"), "utf8"));
const sheets = S.specTables.filter((t) => C.isSheetNo(t.n) && /^Datasheet: (HC|KH)-/.test(t.title));
const recs = C.fromSupplier(S).filter((o) => C.isSheetNo(o.n));
const of = (set, engine, kind = "engine") => recs.find((o) => o.genset === set && (!engine || o.kind !== "engine" || o.model === engine) && o.kind === kind);
const val = (o, key, label) => (o.specs.find((x) => x.key === key && (!label || x.label === label)) || {}).value;
const enc = (o, key) => ((o.encSpecs || []).find((x) => x.key === key) || {}).value;

test("mọi tờ đã lưu đọc lại từ chính dòng đã giữ ra đúng tên tổ máy của tiêu đề", () => {
  assert.ok(sheets.length >= 150, `${sheets.length} tờ`);
  for (const t of sheets) {
    const o = C.sheetPick("kaihua-genset", t.rows);
    assert.ok(o, t.title);
    assert.equal(`Datasheet: ${o.genset}`, t.title);
  }
});

test("HC-BD110 (mẫu HC): hàng định mức của điện áp đầu trang, thông số động cơ, đầu phát, hai bản kích thước", () => {
  const e = of("HC-BD110"), a = of("HC-BD110", null, "alternator");
  assert.deepEqual(e.power, { standby: { kW: 88, kVA: 110 }, prime: { kW: 80, kVA: 100 } });
  assert.equal(e.freq, 50);
  assert.equal(e.model, "4M10G110/5");
  assert.equal(a.model, "TAL-A44-D");
  assert.equal(val(e, "current"), "159");
  assert.equal(val(e, "voltage"), "400/230");
  assert.equal(val(e, "fuel"), "22.1 L/h");
  assert.equal(val(e, "exhFlow"), "21.6 m3/min");
  assert.equal(val(e, "dims"), "2100×700×1300 mm");
  assert.equal(enc(e, "dims"), "2810×1140×1830 mm");
  assert.equal(enc(e, "weight"), "1640 kg");
});

test("KH-24GF (mẫu KH): hàng định mức prime trước standby, kích thước Open / Silent, encMerge không chép đôi", () => {
  const e = of("KH-24GF");
  assert.deepEqual(e.power, { prime: { kVA: 30, kW: 24 }, standby: { kVA: 33, kW: 26 } });
  assert.equal(e.freq, 60);
  assert.equal(e.other, "S0L2-P");
  assert.equal(val(e, "dims"), "1610*730*1285");
  assert.equal(enc(e, "dims"), "2250*1000*1550");
  assert.equal((e.encSpecs || []).filter((x) => x.build === "open").length, 0);
});

test("tờ in model của NCC khác không được nạp: hc-220gf.pdf in \"BF-P220\"", () => {
  assert.ok(!sheets.some((t) => /BF-P220/.test(t.title)));
  assert.ok(!S.sources.some((s) => /\/hc-220gf\.pdf$/.test(s.url)));
});

// PDF câu 8 (d), Khoa 13/12/2026: tờ một động cơ của dòng web ghi hai mã nay nạp, vào cấu hình của dòng web (pdf-cau-8.test.mjs).
test("dòng web ghi hai động cơ (\"4M10G83/6 WP4.1D95E201\", \"WP10D320E200 6M16G350/5\"): tờ nạp (PDF câu 8 d); dòng web khác cùng tên tổ máy thì vẫn nạp", () => {
  for (const g of ["HC-BD100-60", "HC-BD350", "HC-BD825"]) assert.ok(sheets.some((t) => t.title === `Datasheet: ${g}`), g);
  assert.ok(sheets.some((t) => t.title === "Datasheet: HC-150GF")); // web: 1106A-70TG1 / TAD732GE / … ở các dòng khác nhau
});

test("tiêu đề cột định mức HC được giữ trong rows (4 cách PDF tách)", () => {
  const t = sheets.find((x) => x.title === "Datasheet: HC-BD110");
  assert.ok(t.rows.includes("| （COSΦ） | Amps"));
});

test("chốt kiểm chéo: 12V4000G21R mà tờ ghi \"18 in V\" → bỏ số xi lanh", () => {
  const e = recs.find((o) => o.kind === "engine" && o.model === "12V4000G21R" && o.genset === "HC-1000GF");
  if (e) assert.equal(val(e, "cyl"), undefined);
});
