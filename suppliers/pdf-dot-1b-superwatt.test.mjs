// node --test suppliers/pdf-dot-1b-superwatt.test.mjs — PDF đợt 1b (Khoa duyệt 13/12/2026, điều phối): tờ PDF một tổ máy của
// superwatt-swt (SHEET_FORMATS "superwattSWT": "| 1 | Specification of genset | Model：SC1250X"). Dòng lấy từ bảng tờ đã lưu
// trong cn/superwatt-swt.json (chữ xpdf -table + pdfText tách trên GitHub Actions, nguyên văn).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const S = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "superwatt-swt.json"), "utf8"));
const sheets = S.specTables.filter((t) => C.isSheetNo(t.n) && /^Datasheet: S/.test(t.title));
const recs = C.fromSupplier(S).filter((o) => C.isSheetNo(o.n));
const val = (o, key) => (o.specs.find((x) => x.key === key) || {}).value;

test("mọi tờ đã lưu đọc lại từ chính dòng đã giữ ra đúng tên tổ máy của tiêu đề", () => {
  assert.ok(sheets.length >= 25, `${sheets.length} tờ`);
  for (const t of sheets) {
    const o = C.sheetPick("superwatt-swt", t.rows);
    assert.ok(o, t.title);
    assert.equal(`Datasheet: ${o.genset}`, t.title);
  }
});

test("SC1250X: nhãn：giá trị trong ô (kể cả hai cột chạy chung một dòng), standby 1100 kW / 1250 kVA không khớp một tổ máy → bỏ", () => {
  const e = recs.find((o) => o.genset === "SC1250X" && o.kind === "engine");
  assert.equal(e.model, "KTA38-G4");
  assert.equal(e.freq, 60);
  assert.deepEqual(e.power, { prime: { kW: 910, kVA: 1138 } });
  assert.equal(val(e, "disp"), "37.8L");
  assert.equal(val(e, "speed"), "1800r/min");
  assert.equal(val(e, "fuel"), "245L/h");
  assert.equal(val(e, "dims"), "4400×1760×2275");
});

test("đầu trang hai dòng (\"| 1 | Specification\" + \"| of | genset | Model：SCM415X\") vẫn đọc", () => {
  const lines = ["| 1 | Specification", "| of | genset | Model：SCM415X", "Prime power：302kW/378kVA", "Standby power：332kW/415kVA", "Frequency：60Hz",
    "| 2 | Specification of engine | Model：6ZTAA13-G3", "Displacement：13L", "| 3 | Specification of alternator", "| Phases：3"];
  const o = C.sheetPick("superwatt-swt", lines);
  assert.equal(o.genset, "SCM415X");
  assert.equal(o.engine, "6ZTAA13-G3");
  assert.deepEqual(o.power, { prime: { kW: 302, kVA: 378 }, standby: { kW: 332, kVA: 415 } });
  assert.equal(o.freq, 60);
});
