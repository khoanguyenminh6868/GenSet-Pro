// node --test suppliers/pdf-cau-8.test.mjs — PDF câu 8 (Khoa 13/12/2026): tờ PDF một tổ máy ngoài cặp "cùng model + cùng động cơ
// với web" vẫn nạp, mỗi tờ vào ĐÚNG một cấu hình (model + động cơ) của tab Tổ máy / bản chuẩn, số hai cấu hình không trộn:
//   (a) model chưa có trên web → model riêng; (b) động cơ khác web → cấu hình riêng (trừ mã tờ chỉ là mã web viết cắt);
//   (c) pauway "基本功率" để trống (không là prime); (d) dòng web ghi hai mã động cơ → tờ vào cấu hình của dòng đó (cfgRow).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
for (const f of ["conversions.js", "catalog.js", "spec-norm.js", "to-may.js"]) await import(pathToFileURL(path.join(ROOT, "..", "web", f)).href);
const C = globalThis.GenbidCatalog, TM = globalThis.GenbidToMay;
const { sheetTake } = await import("./sheet-datasheets.mjs");
const IDS = ["pauway-tianjin", "voltgent", "kaihua-genset"];
const S = Object.fromEntries(IDS.map((id) => [id, JSON.parse(fs.readFileSync(path.join(ROOT, "cn", `${id}.json`), "utf8"))]));
const rows = TM.indexOf(C.build(IDS.map((id) => S[id])), C.gensetKeyOf);
const rowsOfSheet = (id, n) => rows.filter((r) => r.sid === id && r.uses.some((u) => u.n === n));
const sheetN = (id, genset, engine) => {
  const t = S[id].specTables.filter((x) => C.isSheetNo(x.n) && x.title === `Datasheet: ${genset}`);
  const o = t.map((x) => ({ x, o: C.sheetPick(id, x.rows) })).filter((y) => !engine || C.keyOf(y.o.engine) === C.keyOf(engine));
  assert.equal(o.length, 1, `${id} ${genset} ${engine || ""}: ${o.length} tờ`);
  return o[0].x.n;
};

test("sheetTake: luật nhận tờ (a) / (b) / (d), mã cắt và tần số khác không nhận", () => {
  const sets = new Map([
    [C.gensetKeyOf("X-100"), [{ kind: "engine", model: "NTA855-G1A", freq: 50, n: 101, line: "| X-100 | NTA855-G1A" }]],
    [C.gensetKeyOf("X-200"), [{ kind: "engine", model: "CURSOR13TE2A.S551", freq: 50, n: 101, line: "| X-200 | CURSOR13TE2A.S551" }]],
    [C.gensetKeyOf("X-300"), [{ kind: "engine", model: "WP10D320E200 6M16G350/5", freq: null, n: 119, line: "| X-300 | WP10D320E200 6M16G350/5" }]],
    [C.gensetKeyOf("X-400"), [{ kind: "engine", model: "KTA19-G3", freq: 60, n: 101, line: "| X-400 | KTA19-G3" }]],
  ]);
  assert.deepEqual(sheetTake(sets, { genset: "X-999", engine: "4BTA3.9-G2", freq: 50 }, ""), { take: true, kind: "moi", why: "model chưa có trên web" });
  assert.equal(sheetTake(sets, { genset: "X-100", engine: "NTA855-G1A", freq: 50 }, "").kind, "web");
  // một đầu của mã web mà tờ không ghi mã dài ở đâu: động cơ khác (Cummins NTA855-G1 ≠ NTA855-G1A)
  assert.equal(sheetTake(sets, { genset: "X-100", engine: "NTA855-G1", freq: 50 }, "| Engine | NTA855-G1").kind, "cau-hinh-rieng");
  assert.equal(sheetTake(sets, { genset: "X-100", engine: "QSM11-G1", freq: 50 }, "").kind, "cau-hinh-rieng");
  // ô bị cắt, chính tờ ghi đủ mã ở chỗ khác: cùng mã, không nạp
  const cut = sheetTake(sets, { genset: "X-200", engine: "CURSOR13TE2A.", freq: 50 }, "FPT CURSOR13TE2A.S551\n| Engine model | CURSOR13TE2A.");
  assert.equal(cut.take, false);
  assert.match(cut.why, /viết cắt/);
  assert.equal(sheetTake(sets, { genset: "X-300", engine: "6M16G350/5", freq: 50 }, "").kind, "hai-dong-co");
  assert.equal(sheetTake(sets, { genset: "X-400", engine: "KTA19-G3", freq: 50 }, "").take, false);
});

test("số tờ đã lưu: tờ cũ giữ n, tờ mới sau n cuối của PDF đợt 1", () => {
  const count = (id, lo, hi) => S[id].specTables.filter((t) => t.n >= lo && t.n <= hi).length;
  // PDF câu 8 PR 3: voltgent +42 tờ Industrial Range (n 1552–1593) sau n cuối 1551.
  assert.deepEqual(IDS.map((id) => count(id, 1001, 1999)), [481, 593, 269]);
  assert.deepEqual(IDS.map((id, i) => count(id, [1461, 1536, 1154][i], 1999)), [21, 16 + 42, 116]);
  for (const id of IDS) for (const t of S[id].specTables.filter((x) => C.isSheetNo(x.n))) {
    const src = S[id].sources.find((x) => x.n === t.n);
    assert.ok(src && src.file === `sources/${id}/${t.n}.md` && src.quote[0] === t.rows[0], `${id} n${t.n}`);
  }
});

test("(a) model chưa có trên web: model riêng, chỉ dòng của tờ", () => {
  for (const [id, g, e] of [["pauway-tianjin", "PWY2500TF-6"], ["voltgent", "VS600-5"], ["kaihua-genset", "HC-1200GF"], ["kaihua-genset", "KH-256GF"]]) {
    const n = sheetN(id, g, e), rs = rowsOfSheet(id, n);
    assert.equal(rs.length, 1, `${id} ${g}`);
    assert.equal(rs[0].split, false);
    assert.deepEqual([...new Set(rs[0].uses.map((u) => u.n))], [n], `${id} ${g}`);
  }
});

test("(b) động cơ khác web: cấu hình riêng model@động cơ, số của cấu hình web không lẫn vào", () => {
  const cases = [
    ["pauway-tianjin", "PWC412M", "M15-G5", "M15G6"], ["voltgent", "VS330-5", "DC13 507A 300", "DC090722A0213"],
    ["kaihua-genset", "HC-150GF", "6CTA8.3-G2", "TAD732GE"], ["kaihua-genset", "KH-250GF", "NTA855-G1", "NTA855G1A"],
  ];
  for (const [id, g, e] of cases) {
    const n = sheetN(id, g, e), rs = rowsOfSheet(id, n);
    assert.equal(rs.length, 1, `${id} ${g}`);
    assert.equal(rs[0].split, true, `${id} ${g} tách cấu hình`);
    assert.equal(rs[0].key, `${C.gensetKeyOf(g)}@${C.keyOf(e)}`);
    assert.deepEqual([...new Set(rs[0].uses.map((u) => u.n))], [n], `${id} ${g}: chỉ tờ`);
    const others = rows.filter((r) => r.sid === id && r.mkey === C.gensetKeyOf(g) && r !== rs[0]);
    assert.ok(others.length >= 1 && others.every((r) => !r.uses.some((u) => u.n === n)), `${id} ${g}: cấu hình web không có tờ`);
  }
  // KH-220GF: hai tờ, hai động cơ, hai cấu hình
  const two = ["6LTAA8.9-G3", "6LTAA9.5-G3"].map((e) => rowsOfSheet("kaihua-genset", sheetN("kaihua-genset", "KH-220GF", e))[0].key);
  assert.deepEqual(two, ["KH220GF@6LTAA89G3", "KH220GF@6LTAA95G3"]);
});

test("bản ghi của tờ không gộp với tờ khác cùng tên tổ máy (mergeRepeats): KH-250GF hai động cơ, mỗi tờ đầu phát riêng", () => {
  const recs = C.fromSupplier(S["kaihua-genset"], []);
  for (const e of ["NTA855-G1", "QSM11-G1"]) {
    const n = sheetN("kaihua-genset", "KH-250GF", e);
    const alt = recs.filter((o) => o.n === n && o.kind === "alternator");
    assert.equal(alt.length, 1, e);
    assert.equal(alt[0].also, undefined, `${e}: không gộp tờ khác`);
    const txt = fs.readFileSync(path.join(ROOT, "sources", "kaihua-genset", `${n}.md`), "utf8").replace(/\s+/g, "");
    for (const sp of alt[0].specs) assert.ok(txt.includes(String(sp.value).replace(/\s+/g, "").replace(/mm$/, "")), `${e} ${sp.key} ${sp.value}`);
  }
  // không bản ghi tờ (parts) nào của ba NCC gộp tờ khác
  for (const id of IDS) assert.ok(!C.fromSupplier(S[id], []).some((o) => o.sheetParts && (o.also || []).some((x) => x.n !== o.n)), id);
});

test("(b) mã tờ chỉ là mã web viết cắt: không nạp (voltgent 14, pauway 2)", () => {
  const titles = (id) => new Set(S[id].specTables.filter((t) => C.isSheetNo(t.n)).map((t) => t.title));
  for (const g of ["VFP28-5", "VFP388-5", "VFP470-6"]) assert.ok(!titles("voltgent").has(`Datasheet: ${g}`), g);
  for (const g of ["PWY688Y", "PWY1860"]) assert.ok(!titles("pauway-tianjin").has(`Datasheet: ${g}`), g);
});

test("(d) kaihua 14 dòng web ghi hai mã động cơ: tờ vào đúng cấu hình của dòng web (cfgRow), không tách", () => {
  const sets = ["HC-BD350", "HC-BD825", "HC-BD1650", "HC-BD100-60", "HC-BD125-60", "HC-BD140-60", "HC-BD165-60", "HC-BD200-60",
    "HC-BD250-60", "HC-BD275-60", "HC-BD315-60", "HC-BD385-60", "HC-BD415-60", "HC-BD550-60"];
  const recs = C.fromSupplier(S["kaihua-genset"], []);
  for (const g of sets) {
    const n = sheetN("kaihua-genset", g), rs = rowsOfSheet("kaihua-genset", n);
    assert.equal(rs.length, 1, g);
    assert.equal(rs[0].split, false, `${g}: model không tách`);
    assert.ok(rs[0].uses.some((u) => u.n === 119), `${g}: cùng cấu hình với dòng web n119`);
    const r = recs.filter((o) => o.n === n);
    assert.ok(r.length && r.every((o) => o.cfgRow && [119, 127].includes(o.cfgRow.n) && o.cfgRow.name === g), `${g}: cfgRow`);
  }
  // HC-BD100-60: dòng web đọc ra hai bản ghi động cơ → cấu hình "4M10G83/6+WP41D95E201"
  assert.equal(rowsOfSheet("kaihua-genset", sheetN("kaihua-genset", "HC-BD100-60"))[0].eng, "4M10G83/6+WP41D95E201");
  // kaihua: chỉ tờ của 14 dòng hai mã mang cfgRow
  assert.deepEqual([...new Set(recs.filter((o) => o.cfgRow).map((o) => o.genset))].sort(), sets.slice().sort());
  assert.ok(!C.fromSupplier(S.voltgent, []).some((o) => o.cfgRow));
});

// soát #1565 N1 (điều phối 13/12/2026): "403D-15G" (tờ) và "403D-15G L" (web) KHÔNG gộp — hai cấu hình, mỗi cấu hình số của nguồn mình.
test("pauway: ô web \"403D-15G L\" (chữ L không là mã) — tờ 403D-15G là cấu hình riêng, 11 model giữ hai cấu hình như main", () => {
  assert.ok(!C.fromSupplier(S["pauway-tianjin"], []).some((o) => o.cfgRow));
  for (const g of ["PWP14", "PWP22", "PWP338", "PWP385", "PWP440", "PWP440A", "PWP501", "PWP550", "PWP550A", "PWP650", "PWP715"]) {
    const n = sheetN("pauway-tianjin", g), rs = rowsOfSheet("pauway-tianjin", n);
    assert.equal(rs.length, 1, g);
    assert.equal(rs[0].split, true, `${g}: tách`);
    assert.deepEqual([...new Set(rs[0].uses.map((u) => u.n))], [n], `${g}: cấu hình tờ chỉ có tờ`);
    const web = rows.filter((r) => r.sid === "pauway-tianjin" && r.mkey === C.gensetKeyOf(g) && r !== rs[0]);
    assert.equal(web.length, 1, g);
    assert.ok(/L$/.test(web[0].eng) && !web[0].uses.some((u) => u.n === n), `${g}: cấu hình web không có tờ`);
  }
});

test("configsOf: use có cfgRow lấy động cơ của dòng web đó", () => {
  const eng = (key) => ({ key });
  const u = (n, row, kind, extra = {}) => ({ supplierId: "x", n, table: 0, row, kind, genset: "M1", ...extra });
  const web1 = u(1, 0, "engine"), web2 = u(1, 0, "engine"), sheet = u(1001, 1, "engine", { cfgRow: { n: 1, table: 0, row: 0, name: "M1" } });
  const id = (v) => JSON.stringify([v.supplierId, v.n, v.table, v.row, "M1"]);
  const items = [[eng("A"), web1, false, "M1", id(web1), "M1"], [eng("B"), web2, false, "M1", id(web2), "M1"], [eng("B"), sheet, false, "M1", id(sheet), "M1"]];
  const cfg = TM.configsOf(items);
  assert.deepEqual(items.map((it) => cfg(it).key), ["M1", "M1", "M1"]);
  assert.equal(cfg(items[2]).eng, "A+B");
  const lone = [[eng("A"), web1, false, "M1", id(web1), "M1"], [eng("B"), { ...sheet, cfgRow: undefined }, false, "M1", id(sheet), "M1"]];
  const cfg2 = TM.configsOf(lone);
  assert.deepEqual(lone.map((it) => cfg2(it).key), ["M1@A", "M1@B"]);
});

test("(c) pauway PWSC: \"基本功率\" để trống — không prime, không giữ dòng, không nhãn", () => {
  const B = S["pauway-tianjin"].specTables.filter((t) => C.isSheetNo(t.n) && t.rows.some((r) => /^\| 发动机参数 \| /.test(r)));
  assert.ok(B.length >= 100, `${B.length} tờ mẫu 柴油发电机组`);
  const recs = C.fromSupplier(S["pauway-tianjin"], []).filter((o) => B.some((t) => t.n === o.n));
  let inText = 0;
  for (const t of B) {
    const txt = fs.readFileSync(path.join(ROOT, "sources", "pauway-tianjin", `${t.n}.md`), "utf8");
    if (/基本功率/.test(txt)) inText++;
    assert.ok(!t.rows.some((r) => /基本功率/.test(r)), `n${t.n}: dòng 基本功率 không giữ`);
  }
  assert.ok(inText >= 100, `${inText} tờ ghi 基本功率`);
  for (const o of recs) {
    assert.ok(!(o.power && o.power.prime), `${o.genset}: không prime`);
    assert.ok(!o.specs.some((sp) => /基本功率/.test(sp.label)), `${o.genset}: không nhãn 基本功率`);
  }
});
