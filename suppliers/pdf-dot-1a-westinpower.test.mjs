// node --test suppliers/pdf-dot-1a-westinpower.test.mjs — PDF đợt 1a (tiếp, 13/12/2026, điều phối): tờ PDF một tổ máy của
// westinpower (SHEET_FORMATS "westinpowerT": "Excellent Power Solution" / "| TP2500T | 50Hz POWERED BY PERKINS SERIES" /
// "TECHNICAL SPECIFICATIONS" / "DIESEL GENERATING SET 400/230V-50Hz-3Phase"). Dòng lấy từ bảng tờ đã lưu trong cn/westinpower.json.
// Bẫy: 148 bảng tờ cũ (crawl-datasheets, dòng đầu "| Model | TP2500T") CÙNG dạng tiêu đề "Datasheet: TP…" → `owns`: bảng chỉ
// thuộc mẫu khi dòng đầu là dòng của bộ đọc này; bảng cũ không đọc lại giữ cách đọc cũ.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const S = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "westinpower.json"), "utf8"));
const F = C.SHEET_FORMATS.find((f) => f.supplierId === "westinpower");
const sheets = S.specTables.filter((t) => C.isSheetNo(t.n) && F.title.test(t.title));
const mine = sheets.filter((t) => F.owns(t)), old = sheets.filter((t) => !F.owns(t));
const recs = C.fromSupplier(S).filter((o) => C.isSheetNo(o.n));
const at = (n, kind = "engine") => recs.find((o) => o.n === n && o.kind === kind);
const sp = (o, key) => (o.specs || []).find((x) => x.key === key);
const val = (o, key) => (sp(o, key) || {}).value;

test("120 tờ đọc bằng mẫu mới, đọc lại từ chính dòng đã giữ ra đúng tên tổ máy của tiêu đề; bảng tờ cũ vẫn đọc như cũ", () => {
  assert.equal(mine.length, 120, `${mine.length} tờ`);
  for (const t of mine) {
    const o = C.sheetPick("westinpower", t.rows);
    assert.ok(o, t.title);
    assert.equal(`Datasheet: ${o.genset}`, t.title);
  }
  assert.equal(old.length, 26); // (+ 3 bảng tờ cũ tiêu đề khác dạng)
  // (TP220LS / TP220TS …: hai tờ cùng model + động cơ ở 50 Hz và 60 Hz 127/220 V, 220/380 V → không nạp, bảng cũ còn bản ghi)
  for (const t of old) assert.ok(recs.some((o) => o.n === t.n), t.title);
});

test("TP2500T: hai mức công suất, động cơ + đầu phát hai chỗ cùng mã, tiêu hao từng mức như ô ghi", () => {
  const e = at(1001), a = at(1001, "alternator");
  assert.equal(e.genset, "TP2500T");
  assert.deepEqual(e.power, { standby: { kVA: 2500, kW: 2000 }, prime: { kVA: 2250, kW: 1800 } });
  assert.equal(e.model, "4016-61TRG3");
  assert.equal(e.freq, 50);
  assert.equal(a.model, "S7L1D-J41");
  assert.deepEqual([sp(e, "fuel").value, sp(e, "fuel").unitCell], ["470", "Litre/hour"]);
  assert.equal(val(e, "fuel75"), "344L");
  assert.equal(val(e, "fuel50"), "234L");
  assert.equal(val(e, "intakeAir"), "175L/min");
  assert.equal(val(e, "cyl"), "16 /60° V");
  assert.equal(val(e, "speed"), "1500 RPM");
});

test("g/kWh không qua luật 100 % > 75 % > 50 % (TX2750T 192 / 195 / 211 g/kWh); L/h trái luật thì bỏ (TP385T 78.4 / 79.2 / 82.1)", () => {
  const e = at(1003);
  assert.deepEqual(["fuel", "fuel75", "fuel50"].map((k) => val(e, k)), ["192g/kWh", "195g/kWh", "211g/kWh"]);
  assert.deepEqual([val(e, "elecv"), sp(e, "elecv").unitCell], ["24", "V"]);
  assert.equal(val(e, "asp"), "Turbocharged & Air-to-air");
  const t = at(1103);
  assert.equal(t.genset, "TP385T");
  assert.deepEqual(["fuel", "fuel75", "fuel50"].map((k) => val(t, k)), [undefined, undefined, undefined]);
});

test("mã đầu phát chỉ khác dấu cách (\"LSA 50.2 L8\" / \"LSA50.2 L8\") là một mã; mã động cơ dấu － toàn chiều rộng đọc như '-'", () => {
  assert.equal(at(1025, "alternator").model, "LSA50.2 L8");
  assert.equal(val(at(1025, "alternator"), "excit") ?? val(at(1025), "excit"), "AREP");
  assert.equal(at(1117).model, "1106A-70TAG4");
  assert.ok(at(1117).makes.some((m) => m.name === "Perkins"));
});

test("tên tệp \"TP22T-404D-22G\" mà tờ in \"TP22T-1\": tên lệch, không nạp", () => {
  assert.ok(!S.specTables.some((t) => t.title === "Datasheet: TP22T-1"));
});

test("luật hình học của sheetGates chạy với \"152mm×180 mm\" (soát #1628 mục 1): 119 / 120 tờ đạt; n1022 chỉ bỏ ô bore (SHEET_BORE_ONLY)", () => {
  const t = mine.find((x) => x.n === 1022);
  assert.ok(t.rows.includes("| Bore and Stroke | 152mm×180 mm"), "dòng tờ còn y nguyên");
  const e = at(1022), v = (k) => (e.specs.find((x) => x.key === k) || {}).value;
  assert.equal(e.model, "YC6C1660-D30");
  assert.equal(v("bore"), undefined);
  assert.equal(v("cyl"), "6/ L");
  assert.equal(v("disp"), "39.58 L");
  // Các tờ khác: bore + cyl + disp đều còn và khớp nhau trong 5 %.
  let n = 0;
  for (const o of recs.filter((x) => x.kind === "engine" && x.n !== 1022 && mine.some((m) => m.n === x.n))) {
    const g = (k) => (o.specs.find((x) => x.key === k) || {}).value, b = String(g("bore") || "").match(/(\d+(?:\.\d+)?)\s*(?:mm)?\s*[×xX*]\s*(\d+(?:\.\d+)?)/i);
    if (!b || !g("cyl") || !/l/i.test(String(g("disp") || ""))) continue;
    const L = parseFloat(g("cyl")) * Math.PI / 4 * b[1] ** 2 * b[2] / 1e6;
    assert.ok(Math.abs(L / parseFloat(g("disp")) - 1) <= 0.05, `${o.n} ${o.model}`);
    n++;
  }
  assert.ok(n >= 110, `${n} tờ kiểm được`);
  // Ngoại lệ chỉ áp khi ô bore còn y chữ: đổi chữ thì luật bỏ cả ba ô như thường.
  const s2 = { ...S, specTables: S.specTables.map((x) => (x.n === 1022 ? { ...x, rows: x.rows.map((r) => (r === "| Bore and Stroke | 152mm×180 mm" ? "| Bore and Stroke | 152 mm×180 mm" : r)) } : x)) };
  const e2 = C.fromSupplier(s2).find((o) => o.n === 1022 && o.kind === "engine");
  if (e2) assert.ok(!e2.specs.some((x) => ["bore", "cyl", "disp"].includes(x.key)));
});

test("bảng tờ cũ cùng dạng tiêu đề (dòng đầu \"| Model | …\") không thuộc mẫu", () => {
  assert.equal(F.owns({ rows: ["| Model | TP220LS", "| Power(ESP) | kVA/kw | 220/176"] }), false);
  assert.equal(F.owns({ rows: ["Excellent Power Solution", "| TP2500T | 50Hz POWERED BY PERKINS SERIES"] }), true);
});
