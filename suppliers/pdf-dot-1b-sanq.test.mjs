// node --test suppliers/pdf-dot-1b-sanq.test.mjs — PDF đợt 1b (Khoa duyệt 13/12/2026, điều phối): tờ PDF một tổ máy của
// sanq-power (SHEET_FORMATS "sanqSQ": "Model ：SQP10（S）"). Dòng lấy từ bảng tờ đã lưu trong cn/sanq-power.json (chữ xpdf
// -table + pdfText tách trên GitHub Actions, nguyên văn).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const S = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "sanq-power.json"), "utf8"));
const sheets = S.specTables.filter((t) => C.isSheetNo(t.n) && /^Datasheet: SQ/.test(t.title));
const recs = C.fromSupplier(S).filter((o) => C.isSheetNo(o.n));
const of = (set, engine, kind = "engine") => recs.find((o) => o.genset === set && o.kind === kind && (kind !== "engine" || o.model === engine) && (kind === "engine" || o.other === engine));
const val = (o, key) => (o.specs.find((x) => x.key === key) || {}).value;
const enc = (o, key) => ((o.encSpecs || []).find((x) => x.key === key) || {}).value;

test("mọi tờ đã lưu đọc lại từ chính dòng đã giữ ra đúng tên tổ máy của tiêu đề (bỏ \"（S）\")", () => {
  assert.ok(sheets.length >= 175, `${sheets.length} tờ`);
  for (const t of sheets) {
    const o = C.sheetPick("sanq-power", t.rows);
    assert.ok(o, t.title);
    assert.equal(`Datasheet: ${o.genset}`, t.title);
    assert.match(t.rows[0], /^Model ：SQ\S+[（(]S[）)]$/);
  }
});

test("SQP10 / 403A-11G1: công suất đầu trang = dòng định mức, thông số động cơ, đầu phát, hai bản kích thước", () => {
  const e = of("SQP10", "403A-11G1"), a = of("SQP10", "403A-11G1", "alternator");
  assert.deepEqual(e.power, { standby: { kW: 8, kVA: 10 }, prime: { kW: 7, kVA: 9 } });
  assert.equal(e.freq, 50);
  assert.equal(a.model, "PI044E");
  assert.equal(val(e, "disp"), "1.131L");
  assert.equal(val(e, "bore"), "77*81(mm)");
  assert.equal(val(e, "speed"), "1500rpm");
  assert.equal(val(e, "fuel"), "3.0Liter/H");
  assert.equal(val(e, "asp"), "Naturally aspirated");
  assert.equal(val(e, "dims"), "1260mmx630mmx730mm");
  assert.equal(val(e, "weight"), "450");
  assert.equal(enc(e, "dims"), "2200mmx1033mmx1304mm");
  // 896 kg ở 10 kVA = 89,6 kg/kVA: trái luật kiểm chéo (2–60 kg/kVA), bỏ, không sửa
  assert.equal(enc(e, "weight"), undefined);
});

test("hai tờ cùng tên tổ máy, khác động cơ, cùng đầu phát: hai bản ghi đầu phát, mỗi bản số của tờ mình", () => {
  const a1 = of("SQP10", "403A-11G1", "alternator"), a2 = of("SQP10", "403D-11G", "alternator");
  assert.ok(a1 && a2 && a1 !== a2);
  assert.equal(val(a1, "dims"), "1260mmx630mmx730mm");
  assert.equal(val(a2, "dims"), "1500mmx650mmx1225mm");
});

test("tờ tự mâu thuẫn: đầu trang khác dòng định mức → không có công suất; đầu phát khác dòng Generator: → không dựng đầu phát", () => {
  const t = sheets.find((x) => x.rows.includes("| 400/230 | 50 | 3 | 0.8 | 800/640 | 752/580"));
  assert.ok(t);
  const o = C.sheetPick("sanq-power", t.rows);
  assert.equal(o.power, undefined);
  const lines = ["Model ：SQC565-6（S）", "| • | Generator: Stamford HCI444F", "Engine Data", "| • | Manufacturer/Model | CCEC Cummins KTA19-G3", "Alternator Data", "| • Manufacture/Type | Stamford/HCI544C"];
  const p = C.sheetPick("sanq-power", lines);
  assert.equal(p.engine, "KTA19-G3");
  assert.equal(p.alt, undefined);
});
