// node --test suppliers/pdf-dot-1a-landtop.test.mjs — PDF đợt 1a (Khoa 13/12/2026, điều phối): tờ PDF một tổ máy của
// landtop-fuzhou (SHEET_FORMATS "landtopLTP": "Web: www.landtop.cn …" / "| LTP-10P | Generator" / "Specification"). Dòng lấy từ
// bảng tờ đã lưu trong cn/landtop-fuzhou.json (chữ xpdf -table + pdfText, nguyên văn).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const S = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "landtop-fuzhou.json"), "utf8"));
const sheets = S.specTables.filter((t) => C.isSheetNo(t.n) && /^Datasheet: LTP/.test(t.title));
const recs = C.fromSupplier(S).filter((o) => C.isSheetNo(o.n));
const of = (set, kind = "engine") => recs.find((o) => o.genset === set && o.kind === kind);
const val = (o, key) => (o.specs.find((x) => x.key === key) || {}).value;
const sp = (o, key) => o.specs.find((x) => x.key === key);
const enc = (o, key) => ((o.encSpecs || []).find((x) => x.key === key) || {});

test("mọi tờ đã lưu đọc lại từ chính dòng đã giữ ra đúng tên tổ máy của tiêu đề", () => {
  // 78 + LTP47R (hai bản chữ giống hệt, hai-to-mot-ban, Khoa duyệt 13/12/2026)
  assert.equal(sheets.length, 79, `${sheets.length} tờ`);
  for (const t of sheets) {
    const o = C.sheetPick("landtop-fuzhou", t.rows);
    assert.ok(o, t.title);
    assert.equal(`Datasheet: ${o.genset}`, t.title);
  }
});

test("LTP10P: công suất hai mức, tần số, động cơ + đầu phát trang 1, nhãn ghi đơn vị (unitCell), khối lượng hai bản", () => {
  const e = of("LTP10P"), a = of("LTP10P", "alternator");
  assert.deepEqual(e.power, { standby: { kW: 8, kVA: 10 }, prime: { kW: 7, kVA: 9 } });
  assert.equal(e.freq, 50);
  assert.equal(a.model, "LTP164S-7");
  assert.equal(val(e, "voltage"), "400V");
  assert.equal(val(e, "current"), "13A");
  assert.equal(val(e, "cyl"), "3");
  assert.deepEqual([sp(e, "bore").value, sp(e, "bore").unitCell], ["77*81", "mm"]);
  assert.deepEqual([sp(e, "disp").value, sp(e, "disp").unitCell], ["1.131", "L"]);
  assert.deepEqual([val(e, "weight"), sp(e, "weight").unitCell], ["400", "kg"]);
  assert.deepEqual([enc(e, "weight").value, enc(e, "weight").build], ["556", "enclosed"]);
  assert.equal(val(e, "dims"), undefined); // ba ô Length / Width / Height: không ghép
  assert.equal(val(a, "insul"), "H");
  assert.equal(val(a, "vreg"), "≦±1%");
});

test("cột Engine Data / Alternator Data đan dòng: nhãn ghi ở cả hai cột (Brand, Model, Rated Power) không đọc", () => {
  const e = of("LTP10P");
  assert.equal(e.specs.some((x) => /^(Brand|Model|Rated Power \(KW\)|Frequency\/Speed)$/.test(x.label)), false);
});

test("ô nạp khí bị PDF cắt (\"Turbocharged and\" + dòng sau) không đọc", () => {
  for (const t of sheets) {
    const o = C.sheetPick("landtop-fuzhou", t.rows), a = o.specs.find((x) => x.key === "asp");
    if (a) assert.match(a.value, /^(Turbocharged|Naturally aspirated|Turbocharged and intercooled)$/);
  }
});

test("dung tích ghi đơn vị ở nhãn \"Displacement (L)\" được đọc; số trơ không đơn vị ở NCC khác vẫn bỏ", () => {
  const e = of("LTP10P");
  assert.ok(e.specs.some((x) => x.key === "disp"));
});
