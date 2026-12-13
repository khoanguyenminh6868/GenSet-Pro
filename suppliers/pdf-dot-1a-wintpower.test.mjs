// node --test suppliers/pdf-dot-1a-wintpower.test.mjs — PDF đợt 1a (tiếp, 13/12/2026, điều phối): tờ PDF một tổ máy của wintpower
// (SHEET_FORMATS "wintpowerWT", hai mẫu: "WT-C25 Technical Data sheet" có dòng tổ máy "| WT-C25 | 22 | 25 | 18 | 20 | … |", và
// "WT-R22 22KVA Technical Data sheet" có "| GENSET MODEL NO. | WT-R22"). Dòng lấy từ bảng tờ đã lưu trong cn/wintpower.json.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const S = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "wintpower.json"), "utf8"));
const sheets = S.specTables.filter((t) => C.isSheetNo(t.n) && /^Datasheet: WT-/.test(t.title));
const recs = C.fromSupplier(S).filter((o) => C.isSheetNo(o.n));
const tab = (genset) => sheets.find((t) => t.title === `Datasheet: ${genset}`);
const at = (genset, kind = "engine") => recs.find((o) => o.n === tab(genset).n && o.kind === kind);
const sp = (o, key) => o.specs.find((x) => x.key === key);
const val = (o, key) => (sp(o, key) || {}).value;

test("mọi tờ đã lưu đọc lại từ chính dòng đã giữ ra đúng tên tổ máy của tiêu đề; bảng tờ đầu phát cũ (WT164G …) giữ nguyên", () => {
  assert.equal(sheets.length, 71, `${sheets.length} tờ`);
  for (const t of sheets) {
    const o = C.sheetPick("wintpower", t.rows);
    assert.ok(o, t.title);
    assert.equal(`Datasheet: ${o.genset}`, t.title);
  }
  assert.equal(S.specTables.filter((t) => t.n >= 1001 && t.n <= 1015 && /^Datasheet: WT\d/.test(t.title)).length, 15);
});

test("mẫu C: thứ tự cột công suất theo dòng tiêu đề (Prime trước ở WT-C44, Standby trước ở WT-C880), động cơ + đầu phát của dòng tổ máy", () => {
  const e = at("WT-C44"), a = at("WT-C44", "alternator");
  assert.deepEqual(e.power, { prime: { kVA: 40, kW: 32 }, standby: { kVA: 44, kW: 36 } });
  assert.equal(e.model, "4BT3.9-G2");
  assert.equal(e.freq, 50);
  assert.equal(a.model, "LSA42.3 S5");
  assert.deepEqual([sp(e, "bore").value, sp(e, "bore").unitCell], ["102X120", "mm"]);
  assert.deepEqual([sp(e, "coolant").value, sp(e, "coolant").unitCell], ["28", "L"]);
  const t880 = tab("WT-C880");
  if (t880) assert.deepEqual(at("WT-C880").power, { standby: { kVA: 880, kW: 720 }, prime: { kVA: 800, kW: 640 } });
});

test("mẫu C: dòng tổ máy \"4B3.9-G1\" ↔ trang thông số \"Cummins 4BT3.9-G1\" (WT-C25): hai mã động cơ, không nạp", () => {
  assert.equal(tab("WT-C25"), undefined);
});

test("mẫu R: chỉ Standby; \"Continuous output\" không là prime (Khoa 20/11/2026); động cơ, đầu phát, BĐK, kích thước hai bản", () => {
  const e = at("WT-R22"), a = at("WT-R22", "alternator");
  assert.deepEqual(e.power, { standby: { kW: 18, kVA: 22 } });
  assert.equal(e.model, "N4100DS-30");
  assert.equal(a.model, "WT184G18");
  assert.equal(val(e, "current"), "32A");
  assert.deepEqual([sp(e, "disp").value, sp(e, "disp").unitCell], ["3.61", "L"]);
  assert.equal(val(e, "dims"), "1750x800x1300");
  assert.equal(((e.encSpecs || []).find((x) => x.key === "dims") || {}).value, "2300x980x1450");
  assert.match(val(e, "controller"), /HGM6120NC$/);
  assert.equal(val(a, "avr"), "AVR AS440");
});
