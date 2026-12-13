// node --test suppliers/pdf-dot-1-pauway.test.mjs — PDF đợt 1 (Khoa 12/12/2026, điều phối): tờ PDF một tổ máy của pauway-tianjin
// (SHEET_FORMATS "pauway", `parts: true`) đọc vào bản ghi động cơ + đầu phát + thông số tổ máy (partsRecords), chốt kiểm chéo
// (sheetGates). Dòng lấy từ bảng tờ đã lưu trong cn/pauway-tianjin.json (chữ xpdf -table + pdfText của tờ, nguyên văn).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const S = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "pauway-tianjin.json"), "utf8"));
const sheets = S.specTables.filter((t) => C.isSheetNo(t.n) && /^Datasheet: PW/.test(t.title));
const notes = [];
const recs = C.fromSupplier(S, notes).filter((o) => C.isSheetNo(o.n));
const of = (set, kind = "engine") => recs.find((o) => o.genset === set && o.kind === kind);
const val = (o, key, label) => (o.specs.find((x) => x.key === key && (!label || x.label === label)) || {}).value;

test("mọi tờ đã lưu đọc lại từ chính dòng đã giữ ra đúng tên tổ máy của tiêu đề", () => {
  assert.ok(sheets.length >= 400, `${sheets.length} tờ`);
  for (const t of sheets) {
    const o = C.sheetPick("pauway-tianjin", t.rows);
    assert.ok(o, t.title);
    assert.equal(`Datasheet: ${o.genset}`, t.title);
    assert.equal(C.sheetPick("pauway-tianjin", o.rows).genset, o.genset);
  }
});

test("PWC1000 (mẫu 发电机组 / 技术参数表): công suất, động cơ, đầu phát, thông số", () => {
  const e = of("PWC1000"), a = of("PWC1000", "alternator");
  assert.deepEqual(e.power, { prime: { kW: 730, kVA: 912 }, standby: { kW: 800, kVA: 1000 } });
  assert.equal(e.freq, 50);
  assert.equal(e.model, "KTA38-G2A");
  assert.deepEqual(e.makes.map((m) => m.name), ["Cummins"]);
  assert.equal(e.other, "TAL A49 E");
  assert.equal(a.model, "TAL A49 E");
  assert.deepEqual(a.makes.map((m) => m.name), ["Leroy-Somer"]);
  assert.equal(val(e, "engPower", "主用功率"), "813kW");
  assert.equal(val(e, "engPower", "备用功率"), "896kW");
  assert.equal(val(e, "bore"), "159×159mm");
  assert.equal(val(e, "disp"), "38L");
  assert.equal(val(e, "fuel"), "198.8L/h");
  assert.equal(val(e, "current"), "1446");
  assert.equal(val(e, "dims"), "4375×2060×2445mm");
  assert.equal(val(a, "eff"), "96.8");
  assert.equal(val(a, "insul"), "H/H");
  // the record's line is the sheet's head line (mergeRepeats must not fold two sheets of one engine)
  assert.equal(e.line, "| 型号：PWC1000 | 400V丨50Hz丨1500RPM");
});

test("PWSC (mẫu 柴油发电机组): chỉ standby — 基本功率 không được coi là prime", () => {
  const e = of("PWSC16");
  assert.deepEqual(e.power, { standby: { kW: 13, kVA: 16 } });
  assert.equal(of("PWSC16", "alternator").model, "PA164D");
  assert.equal(val(e, "phase", "项数"), "3");
});

test("chốt kiểm chéo bỏ số trái luật của chính tờ, không sửa số", () => {
  // PWP17: 161 / 122 / 83 L/h cho 12 kW (số của máy khác) → bỏ cả ba
  for (const k of ["fuel", "fuel75", "fuel50"]) assert.equal(val(of("PWP17"), k), undefined, k);
  // PWC1250: động cơ standby 971 kW < tổ máy 1000 kW → bỏ
  assert.equal(val(of("PWC1250"), "engPower", "备用功率"), undefined);
  assert.ok(notes.some((x) => x.reason === "tờ: số trái luật kiểm chéo" && /PWP17|161/.test(x.detail)) || notes.some((x) => /161 L\/h|161L\/h/.test(x.detail)));
});

test("PWC1250: trang đầu ghi \"| PRP | NA\" và không ghi kVA prime → không có prime; standby đọc đủ", () => {
  // PWC1250: "| PRP | NA" → prime kW lấy từ dòng định mức 900kW, kVA trang đầu không có ("| 主用功率 | 备用功率 | 1250kVA"): không có prime
  assert.equal(of("PWC1250").power.prime, undefined);
  assert.deepEqual(of("PWC1250").power.standby, { kW: 1000, kVA: 1250 });
});
