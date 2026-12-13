// node --test suppliers/pdf-dot-1b-hosem.test.mjs — PDF đợt 1b (Khoa duyệt 13/12/2026, điều phối): tờ "Technical
// Specifications / Diesel Generator Set" của hosem-power (SHEET_FORMATS "hosemA"). Dòng lấy từ bảng tờ đã lưu trong
// cn/hosem-power.json (chữ xpdf -table + pdfText tách trên GitHub Actions, nguyên văn).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const S = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "hosem-power.json"), "utf8"));
const sheets = S.specTables.filter((t) => C.isSheetNo(t.n) && /^Datasheet: A-/.test(t.title));
const recs = C.fromSupplier(S).filter((o) => C.isSheetNo(o.n));
const of = (set, kind = "engine") => recs.find((o) => o.genset === set && o.kind === kind);
const val = (o, key) => (o.specs.find((x) => x.key === key) || {}).value;
const spec = (o, key) => o.specs.find((x) => x.key === key);
const enc = (o, key) => ((o.encSpecs || []).find((x) => x.key === key) || {}).value;

test("mọi tờ đã lưu đọc lại từ chính dòng đã giữ ra đúng tên tổ máy của tiêu đề", () => {
  assert.ok(sheets.length >= 9, `${sheets.length} tờ`);
  for (const t of sheets) {
    const o = C.sheetPick("hosem-power", t.rows);
    assert.ok(o, t.title);
    assert.equal(`Datasheet: ${o.genset}`, t.title);
  }
});

test("A-P2000: công suất đầu trang, động cơ / BĐK, bản vỏ, đơn vị ở ô riêng giữ nguyên, tiêu hao prime", () => {
  const e = of("A-P2000");
  assert.deepEqual(e.power, { standby: { kW: 1600, kVA: 2000 }, prime: { kW: 1455, kVA: 1818 } });
  assert.equal(e.model, "4016TAG1A");
  assert.equal(e.freq, 50);
  assert.equal(val(e, "controller"), "Deepsea DSE7320");
  assert.equal(enc(e, "dims"), "12192 X 2438 X 2896");
  assert.equal(enc(e, "weight"), "15150");
  assert.deepEqual([spec(e, "tank").value, spec(e, "tank").unitCell], ["2000", "L"]);
  assert.deepEqual([spec(e, "fuel").value, spec(e, "fuel").unitCell], ["389.0", "L/H"]);
  assert.equal(val(e, "cyl"), "16 Cylinder V");
  // "Min. Fuel Consumption | 207.0" (g/kW.Hr, tối thiểu) không là tiêu hao 100 %; "Bore (mm) | 160.00" một mình không là lỗ × hành trình
  assert.ok(!e.specs.some((x) => x.value === "207.0" || x.value === "160.00"));
  // "LSA51.2S6)": ô model có ký tự lạ, không dựng đầu phát
  assert.equal(of("A-P2000", "alternator"), undefined);
});

test("bảng điện áp không có điện áp đầu trang: chỉ nhận khi MỌI dòng ghi đúng bốn số đầu trang", () => {
  const head = ["Technical Specifications", "Diesel Generator Set", "| A-C330H | 230V | 60Hz | 1/8",
    "| Standby Power (ESP) | kVA | 330.0", "| kW | 264.0", "| Prime Power (PRP) | kVA | 300.0", "| kW | 240.0", "| Voltage (V) | Prime", "| Power | (PRP)"];
  const ok = C.sheetPick("hosem-power", [...head, "| 220/127 | 300.0 | 240.0 | 330.0 | 264.0", "| 440/254 | 300.0 | 240.0 | 330.0 | 264.0"]);
  assert.deepEqual(ok.power, { standby: { kW: 264, kVA: 330 }, prime: { kW: 240, kVA: 300 } });
  const bad = C.sheetPick("hosem-power", [...head, "| 220/127 | 300.0 | 240.0 | 330.0 | 264.0", "| 440/254 | 302.0 | 240.0 | 330.0 | 264.0"]);
  assert.equal(bad.power, undefined);
});
