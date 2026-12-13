// node --test suppliers/pdf-dot-1b-agg.test.mjs — PDF đợt 1b (Khoa duyệt 13/12/2026, điều phối): tờ "GENERATOR SPECIFICATION"
// của agg-power (SHEET_FORMATS "aggDG"). Dòng lấy từ bảng tờ đã lưu trong cn/agg-power.json (chữ xpdf -table + pdfText tách
// trên GitHub Actions, nguyên văn).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const S = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "agg-power.json"), "utf8"));
const sheets = S.specTables.filter((t) => C.isSheetNo(t.n) && /^Datasheet: /.test(t.title));
const recs = C.fromSupplier(S).filter((o) => sheets.some((t) => t.n === o.n));
const val = (o, key) => (o.specs.find((x) => x.key === key) || {}).value;
const enc = (o, key) => ((o.encSpecs || []).find((x) => x.key === key) || {}).value;

test("mọi tờ đã lưu đọc lại từ chính dòng đã giữ ra đúng tên tổ máy của tiêu đề", () => {
  assert.ok(sheets.length >= 30, `${sheets.length} tờ`);
  for (const t of sheets) {
    const o = C.sheetPick("agg-power", t.rows);
    assert.ok(o, t.title);
    assert.equal(`Datasheet: ${o.genset}`, t.title);
  }
});

test("S313E5: PRP / EPS (kVA rồi kW), bản trần / cách âm, tiêu hao prime, số trái luật hình học xi lanh bị bỏ", () => {
  const e = recs.find((o) => o.genset === "S313E5" && o.kind === "engine");
  assert.deepEqual(e.power, { prime: { kW: 220, kVA: 275 }, standby: { kW: 250, kVA: 313 } });
  assert.equal(e.freq, 50);
  assert.equal(val(e, "voltage"), "400/230V");
  assert.equal(val(e, "fuel"), "50.6");
  assert.equal(val(e, "speed"), "1500rpm");
  assert.equal(val(e, "dims"), "3280*1050*1955");
  assert.equal(enc(e, "dims"), "4212*1270*2322");
  assert.equal(enc(e, "tank"), "650");
  // tờ ghi 6L, 130x140mm, 9.3L: 6 × π/4 × 130² × 140 = 11,15 L ≠ 9,3 L → bỏ cả ba
  assert.equal(val(e, "disp"), undefined);
});

test("tổ máy khí (\"| ITEMS\" + \"COP\", MJ/H): không đọc công suất", () => {
  const lines = ["CU1250G5-NG", "Industrial Range Powered By Cummins", "GENERATOR SPECIFICATION", "| voltage | ITEMS", "COP",
    "| PRP: Prime power … | Power | 1250kVA", "| 8528. | Power | 1000kW", "| x | Frequency / Phase / Power factor | 50Hz / 3P / PF0.8"];
  const o = C.sheetPick("agg-power", lines);
  assert.equal(o.genset, "CU1250G5-NG");
  assert.equal(o.power, undefined);
  assert.equal(o.freq, 50);
});
