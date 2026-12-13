// node --test suppliers/pdf-dot-1a-fdk.test.mjs — PDF đợt 1a (tiếp, 13/12/2026, điều phối): tờ PDF một tổ máy của fdk-energy
// (SHEET_FORMATS "fdkFDK": "DATA SHEET" / "DIESEL GENERATOR 200KW" / "MODEL#FDK-CG250/H1" / "50HZ/1500RPM"). Dòng lấy từ bảng tờ đã
// lưu trong cn/fdk-energy.json (chữ xpdf -table + pdfText, nguyên văn).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const S = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "fdk-energy.json"), "utf8"));
const sheets = S.specTables.filter((t) => C.isSheetNo(t.n) && /^Datasheet: FDK-/.test(t.title));
const recs = C.fromSupplier(S).filter((o) => C.isSheetNo(o.n));
const at = (n, kind = "engine") => recs.find((o) => o.n === n && o.kind === kind);
const sp = (o, key) => o.specs.find((x) => x.key === key);
const val = (o, key) => (sp(o, key) || {}).value;
const enc = (o, key) => ((o.encSpecs || []).find((x) => x.key === key) || {});
const nOf = (genset) => sheets.find((t) => t.title === `Datasheet: ${genset}`).n;

test("mọi tờ đã lưu đọc lại từ chính dòng đã giữ ra đúng tên tổ máy của tiêu đề", () => {
  assert.equal(sheets.length, 310, `${sheets.length} tờ`);
  for (const t of sheets) {
    const o = C.sheetPick("fdk-energy", t.rows);
    assert.ok(o, t.title);
    assert.equal(`Datasheet: ${o.genset}`, t.title);
  }
});

test("FDK-CD28/H1: tên in trên tờ (không ghép với \"CD28/H1 CONTACT\" của web), công suất, tần số, động cơ + đầu phát", () => {
  const n = nOf("FDK-CD28/H1"), e = at(n), a = at(n, "alternator");
  assert.equal(n, 1001); // tờ cũ giữ n theo URL
  assert.equal(e.genset, "FDK-CD28/H1");
  assert.equal(e.model, "4B3.9G2");
  assert.deepEqual(e.power, { prime: { kW: 20, kVA: 25 }, standby: { kW: 22, kVA: 28 } });
  assert.equal(e.freq, 50);
  assert.equal(a.model, "S0L2-M1");
  assert.equal(val(e, "voltage"), "230V/400V");
  assert.deepEqual([sp(e, "bore").value, sp(e, "bore").unitCell], ["102×120", "mm"]);
  assert.equal(val(e, "cyl"), "4");
  assert.deepEqual([sp(e, "coolant").value, sp(e, "coolant").unitCell], ["7.2", "L"]);
  assert.deepEqual([val(e, "dims"), sp(e, "dims").build], ["1750×800×1274", "open"]);
  assert.deepEqual([enc(e, "dims").value, enc(e, "weight").value, enc(e, "weight").build], ["2400X1000X1700", "1450", "enclosed"]);
  assert.equal(val(e, "controller"), "DSE7320");
  assert.equal(val(a, "insul"), "H");
  assert.equal(val(a, "vreg"), "≤±1%");
});

test("\"Friction Energy Output | 35kw\" không là công suất (bảng tờ cũ đọc nó thành rated)", () => {
  for (const o of recs) if (sheets.some((t) => t.n === o.n)) assert.equal((o.power || {}).rated, undefined, `n${o.n}`);
});

test("ô bị PDF cắt không đọc: \"Naturally\" (+ \"aspirated\" dòng khác), \"Turbocharged &\", \"277V/48\"", () => {
  for (const t of sheets) {
    const o = C.sheetPick("fdk-energy", t.rows);
    for (const x of o.specs) {
      if (x.key === "asp") assert.match(x.value, /^(Turbo-charged|Turbo charged|Turbocharged|Naturally aspirated)$/);
      if (x.key === "voltage") assert.match(x.value, /^\d{3}V\/\d{3}V$/);
    }
  }
});

test("tờ ghi hai tên tổ máy (MODEL# ≠ Genset Model) hay hai mã động cơ: không đọc", () => {
  // (CC1000-H1-KTA38-G2A.pdf: "MODEL#FDK-CC1000/H1" over "| Genset Model | FDK-CC800/H1"; CC415-H1-NTAA855-G7.pdf: NTAA855-G7 /
  // NTA855-G7) — on a stored sheet with one line changed.
  const t = sheets.find((x) => x.title === "Datasheet: FDK-CD28/H1");
  assert.equal(C.sheetPick("fdk-energy", t.rows.map((r) => (/^\| Genset Model \| /.test(r) ? "| Genset Model | FDK-CD23/H1" : r))), null);
  const em = t.rows.findIndex((r) => /^\| Engine Model \| /.test(r));
  const o = C.sheetPick("fdk-energy", t.rows.map((r, k) => (k === em ? "| Engine Model | 4B3.9G1" : r)));
  assert.ok(o && !o.engine);
});
