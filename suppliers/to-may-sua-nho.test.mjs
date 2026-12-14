// to-may-sua-nho (brief điều phối 13/12/2026): bốn việc nhỏ ở bộ đọc tờ của web/catalog.js.
// (1) longkai-power: bỏ riêng ô đường kính × hành trình của n1082 LG250C NTA855-G2 ("125*147") và n1074 LG160C QSL8.9-G2 ("114*135")
//     (LONGKAI_DROP; luật Khoa 24/11/2026: ô lệch ≥ 3 NCC khác → bỏ ô, không ghi số thay).
// (2) gfe-power (gfeG): "| Phase / Poles | 3-Phase / 4-Pole" → phase / altPhase / poles, "| Power factor | Cos Φ = 0.8" → pf, chỉ khi
//     dòng đầu tờ "| 50Hz | 1500rpm | 3-Phase | Factor Φ = 0.8" ghi cùng số.
// (3) genlitec n1010 / n1012: xi lanh / dung tích không mất vì ô "85 x110" (SHEET_BORE_ONLY: chỉ bỏ ô đường kính × hành trình).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const recsOf = (id) => C.fromSupplier(JSON.parse(fs.readFileSync(path.join(ROOT, "cn", `${id}.json`), "utf8")), []);
const spec = (r, k) => (r.specs || []).filter((s) => s.key === k).map((s) => s.value);
const one = (recs, n, kind) => { const x = recs.filter((r) => r.n === n && r.kind === kind); assert.equal(x.length, 1, `n${n} ${kind}: ${x.length}`); return x[0]; };

test("longkai n1082 / n1074: bỏ riêng ô đường kính × hành trình, giữ số khác", () => {
  const recs = recsOf("longkai-power");
  const a = one(recs, 1082, "engine"), b = one(recs, 1074, "engine");
  assert.equal(a.model, "NTA855-G2"); assert.equal(a.genset, "LG250C");
  assert.equal(b.model, "QSL8.9-G2"); assert.equal(b.genset, "LG160C");
  assert.deepEqual(spec(a, "bore"), []); assert.deepEqual(spec(b, "bore"), []);
  assert.deepEqual(spec(a, "cyl"), ["6 in line"]); assert.deepEqual(spec(a, "compr"), ["14.0：1"]);
  assert.deepEqual(spec(b, "cyl"), ["6 in line"]); assert.deepEqual(spec(b, "compr"), []);
  // the stored sheet still writes the cells: the drop is the reader's, not the data's
  const cn = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "longkai-power.json"), "utf8"));
  for (const [n, v] of [[1082, "125*147"], [1074, "114*135"]]) assert.ok(cn.specTables.find((t) => t.n === n).rows.some((l) => l.includes(v)), `n${n}`);
});

test("gfe gfeG: pha / số cực / hệ số công suất của trang đầu phát, khớp dòng đầu tờ", () => {
  const recs = recsOf("gfe-power");
  const fmt = C.SHEET_FORMATS.find((f) => f.supplierId === "gfe-power" && f.format === "gfeG");
  const cn = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "gfe-power.json"), "utf8"));
  const sheets = cn.specTables.filter((t) => C.isSheetNo(+t.n) && fmt.title.test(t.title));
  assert.equal(sheets.length, 56);
  for (const t of sheets) {
    const e = one(recs, t.n, "engine");
    const ph = t.rows.find((l) => l.startsWith("| Phase / Poles | ")).match(/\| ([13]-Phase) \/ (\d)-Pole$/);
    assert.deepEqual(spec(e, "phase"), [ph[1]], `n${t.n}`);
    const alt = recs.filter((r) => r.n === t.n && r.kind === "alternator");
    // S1L2-R1 (GFE50PSC n1064, GFE55CSC n1079): a single-phase alternator by the maker's sheet (soát #1361 N2): no altPhase
    for (const a of alt) { assert.deepEqual(spec(a, "altPhase"), a.model === "S1L2-R1" ? [] : [ph[1]], `n${t.n}`); assert.deepEqual(spec(a, "poles"), [ph[2]]); }
    if ([1064, 1079].includes(t.n)) assert.deepEqual(alt.map((a) => a.model), ["S1L2-R1"]);
    assert.deepEqual(spec(e, "poles"), [], "số cực chỉ ở bản ghi đầu phát");
    // GFE35CSC-1: head "Factor Φ = 1", alternator page "Cos Φ = 0.8": two figures, no pf
    assert.deepEqual(spec(e, "pf"), t.n === 1076 ? [] : t.n === 1077 ? ["Cos Φ = 1"] : ["Cos Φ = 0.8"], `n${t.n}`);
  }
  // the sheet's text (sources/) has the lines; the stored rows keep them word for word
  const src = fs.readFileSync(path.join(ROOT, "sources", "gfe-power", "1005.md"), "utf8");
  assert.ok(src.includes("| Phase / Poles | 3-Phase / 4-Pole\n| Power factor | Cos Φ = 0.8"));
});

test("gfe gfeG: dòng đầu tờ khác số thì không đọc", () => {
  const t = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "gfe-power.json"), "utf8")).specTables.find((x) => x.n === 1005);
  const base = C.sheetPick("gfe-power", t.rows);
  assert.deepEqual(base.specs.filter((s) => ["phase", "altPhase", "poles", "pf"].includes(s.key)).map((s) => `${s.key}=${s.value}`),
    ["phase=3-Phase", "altPhase=3-Phase", "poles=4", "pf=Cos Φ = 0.8"]);
  const swap = (from, to) => C.sheetPick("gfe-power", t.rows.map((l) => (l === from ? to : l)));
  const a = swap("| Phase / Poles | 3-Phase / 4-Pole", "| Phase / Poles | 1-Phase / 4-Pole");
  assert.ok(!a.specs.some((s) => ["phase", "altPhase", "poles"].includes(s.key)));
  const b = swap("| Power factor | Cos Φ = 0.8", "| Power factor | Cos Φ = 0.9");
  assert.ok(!b.specs.some((s) => s.key === "pf"));
  assert.ok(b.specs.some((s) => s.key === "phase"));
});

test("genlitec n1010 / n1012: chỉ bỏ ô 85 x110, giữ 4 xi lanh và 2.3 L", () => {
  const recs = recsOf("genlitec");
  for (const [n, m] of [[1010, "4Z2.3-G21"], [1012, "4Z2.3-G11"]]) {
    const e = one(recs, n, "engine");
    assert.equal(e.model, m);
    assert.deepEqual(spec(e, "cyl"), ["4"]); assert.deepEqual(spec(e, "disp"), ["2.3"]); assert.deepEqual(spec(e, "bore"), []);
  }
  // n1041 (4Z2.3-G21, "80 x100", a sheet first loaded by #1648, not an old table): not on the list, the cross-check still drops the three
  const e = one(recs, 1041, "engine");
  assert.deepEqual([spec(e, "cyl"), spec(e, "disp"), spec(e, "bore")], [[], [], []]);
});

test("fdk-energy: 9 tờ chạy lại bộ đọc, datasheets/ = đọc lại chữ sources/ = cn/ (dòng \"| Engine Manufacturer | Cummins\")", () => {
  const ds = JSON.parse(fs.readFileSync(path.join(ROOT, "datasheets", "fdk-energy.json"), "utf8"));
  const cn = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "fdk-energy.json"), "utf8"));
  for (const n of [1034, 1042, 1043, 1044, 1048, 1324, 1327, 1328, 1332]) {
    const md = fs.readFileSync(path.join(ROOT, "sources", "fdk-energy", `${n}.md`), "utf8");
    const o = C.sheetPick("fdk-energy", md.slice(md.indexOf("\n\n") + 2).replace(/\n$/, "").split("\n"));
    const d = ds.filter((t) => t.n === n), c = cn.specTables.filter((t) => t.n === n);
    assert.equal(d.length, 1); assert.equal(c.length, 1);
    assert.deepEqual(d[0].rows, o.rows, `n${n}`); assert.deepEqual(c[0].rows, o.rows, `n${n}`);
    assert.ok(o.rows.includes("| Engine Manufacturer | Cummins"), `n${n}`);
  }
});

test("maverick n1004 AGF-66S: chỉ prime 60 kVA / 48 kW (dòng công suất nhãn \"AGF-69/S\"), không standby; tờ khác như cũ", () => {
  const recs = recsOf("maverick-generators");
  for (const r of recs.filter((x) => x.n === 1004)) assert.deepEqual(r.power, { prime: { kVA: 60, kW: 48 } }, r.kind);
  assert.ok(recs.some((x) => x.n === 1001 && x.power && x.power.standby), "tờ khác giữ standby");
  // the exception needs the alternator block's figures: without them, no power
  const t = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "maverick-generators.json"), "utf8")).specTables.find((x) => x.n === 1004);
  assert.equal(C.sheetPick("maverick-generators", t.rows.filter((l) => l !== "| Alternator prime power (KVA) | 60")).power, undefined);
  assert.equal(C.sheetPick("maverick-generators", t.rows.map((l) => l.replace("| 60 | 48 | 66 | 53", "| 62 | 48 | 66 | 53"))).power, undefined);
});

test("fdk-energy n1088 FDK-P165/H1 1106A-70TAG2: bỏ riêng ô nén \"6:1\" (Khoa duyệt 14/12/2026), dòng tờ giữ, số khác giữ", () => {
  const recs = recsOf("fdk-energy");
  const e = one(recs, 1088, "engine");
  assert.equal(e.model, "1106A-70TAG2");
  assert.deepEqual(spec(e, "compr"), []);
  assert.deepEqual([spec(e, "cyl"), spec(e, "disp"), spec(e, "bore")], [["6"], ["7.01L"], ["105×135"]]);
  const cn = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "fdk-energy.json"), "utf8"));
  assert.ok(cn.specTables.find((t) => t.n === 1088).rows.includes("| Compression Ratio | 6:1"));
  const d = C.SHEET_FORMATS.find((f) => f.supplierId === "fdk-energy").drop.find((x) => x.genset === "FDK-P165/H1");
  assert.equal(d.khoa, "Khoa 14/12/2026");
});

test("mpmc MCL200(S)-1 QSL8.9-G2: ô nén 17.73:1 bỏ (Khoa duyệt bỏ 14/12/2026)", () => {
  const d = C.SHEET_FORMATS.find((f) => f.supplierId === "mpmc-powertech").drop.find((x) => x.engine === "QSL8.9-G2");
  assert.match(d.why, /Khoa duyệt bỏ 14\/12\/2026/); assert.doesNotMatch(d.why, /chờ Khoa/);
  const e = recsOf("mpmc-powertech").find((r) => r.genset === "MCL200(S)-1" && r.kind === "engine" && r.model === "QSL8.9-G2");
  assert.equal(e.n, 1144);
  assert.deepEqual(spec(e, "compr"), []);
});
