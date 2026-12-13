// node --test suppliers/pdf-dot-1-voltgent.test.mjs — PDF đợt 1 (Khoa 12/12/2026, điều phối): tờ PDF một tổ máy của voltgent
// (SHEET_FORMATS "voltgent": "DIESEL GENERATOR SET /", tên tổ máy ở chân trang "| www.voltgent.com | SET | · NN").
// Dòng lấy từ bảng tờ đã lưu trong cn/voltgent.json (chữ xpdf -table + pdfText, nguyên văn).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const S = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "voltgent.json"), "utf8"));
const sheets = S.specTables.filter((t) => C.isSheetNo(t.n) && /^Datasheet: /.test(t.title));
const recs = C.fromSupplier(S).filter((o) => C.isSheetNo(o.n));
const of = (set) => recs.find((o) => o.genset === set && o.kind === "engine");
const val = (o, key) => (o.specs.find((x) => x.key === key) || {}).value;
const enc = (o, key) => ((o.encSpecs || []).find((x) => x.key === key) || {}).value;

test("mọi tờ đã lưu đọc lại từ chính dòng đã giữ ra đúng tên tổ máy của tiêu đề", () => {
  assert.ok(sheets.length >= 500, `${sheets.length} tờ`);
  for (const t of sheets) {
    const o = C.sheetPick("voltgent", t.rows);
    assert.ok(o, t.title);
    assert.equal(`Datasheet: ${o.genset}`, t.title);
  }
});

test("VC138-5-S3: công suất hai mức, động cơ, dòng điện cột Standby, kích thước / khối lượng bản trần và bản cách âm", () => {
  const e = of("VC138-5-S3");
  assert.deepEqual(e.power, { standby: { kVA: 138, kW: 110 }, prime: { kVA: 125, kW: 100 } });
  assert.equal(e.freq, 50);
  assert.equal(e.model, "QSB5.9-G31");
  assert.equal(e.other, null, "tờ không ghi model đầu phát: không gán");
  assert.equal(val(e, "voltage"), "400/230");
  assert.equal(val(e, "current"), "199.2 A");
  assert.equal(val(e, "fuel"), "31.5 L/h");
  assert.equal(val(e, "fuel75"), "26.0 L/h");
  assert.equal(val(e, "fuel50"), "18.3 L/h");
  assert.equal(val(e, "controller"), "Deep Sea DSE6120");
  assert.equal(val(e, "coolant"), "9 L", "đơn vị ở ô đầu dòng sau: \"| L | (engine only)\"");
  assert.equal(val(of("VC275-5"), "intakeAir"), "254 L/s", "đơn vị ở ô đầu dòng sau: \"| L/s | Recommended battery | …\"");
  assert.equal(val(e, "dims"), "2150 × 1050 × 1515 mm");
  assert.equal(val(e, "weight"), "1323 kg");
  assert.equal(enc(e, "dims"), "3050 × 1100 × 1700 mm");
  assert.equal(enc(e, "weight"), "1760 kg");
});

test("ô \"Diesel Engine\" bị cắt ở 11 ký tự: động cơ là dòng \"Engine model\" khi nó bắt đầu bằng cả ô; dòng đó cũng cắt thì không nạp", () => {
  assert.equal(of("VM1500-5").model, "12V4000G14RF"); // "| Diesel Engine | 12V4000G14R"
  assert.equal(of("VFP110-5").model, "NEF45TM2A.S500"); // "| Diesel Engine | NEF45TM2A.S"
  assert.ok(!sheets.some((t) => t.title === "Datasheet: VFP28-5")); // "R24MANS01.23A0" ↔ web R24MANS01.23A01
  assert.ok(!sheets.some((t) => t.title === "Datasheet: VB1100-5-S3")); // 8M33G6D3/5 ↔ 8M33G4D3/5: tờ tự mâu thuẫn
});

// PDF câu 8 (a), Khoa 13/12/2026: tờ của model chưa có trên web nay nạp (pdf-cau-8.test.mjs).
test("không còn bảng tờ cũ \"Datasheet: [EN]\"; tờ của model không có trên web (VS600-5) nạp (PDF câu 8 a)", () => {
  assert.ok(!S.specTables.some((t) => /^Datasheet: \[EN\]/.test(t.title)));
  assert.ok(sheets.some((t) => t.title === "Datasheet: VS600-5"));
});

test("không có bản ghi đầu phát từ tờ voltgent (tờ không ghi model đầu phát)", () => {
  assert.equal(recs.filter((o) => o.kind === "alternator").length, 0);
});
