// node --test suppliers/dung-tich-in3.test.mjs — dung tích "lít (inch khối)" (dung-tich-in3, Khoa duyệt 15/12/2026 câu C3 của
// so-hang-tiep): cổng SPEC.disp của catalog.js nhận ô "50.3 litre (3067 in.3)" / "14 L (855 in³)" / "8.8l (537 cu. in)", spec-norm
// (litreIn3) đọc số lít như ghi khi số inch khối đổi ra khớp ≤ 2 %. Trên cn/ hôm nay chỉ 8 bảng genlitec có ô dạng này tới bộ đọc
// (fg-wilson bị luật litreRound của LABEL_SPEC_SHEETS giữ trống, sunkings n214 / agco n6 không cho bản ghi; 6 tờ Cummins
// cummins-engines n1001–1007 chỉ có ở sources/, đọc qua makerSourceUses của PR so-hang-tiep A).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import "../web/conversions.js";
import "../web/catalog.js";
import "../web/spec-norm.js";

const C = globalThis.GenbidCatalog, SN = globalThis.GenbidSpecNorm;
const load = (id) => JSON.parse(fs.readFileSync(new URL(`./cn/${id}.json`, import.meta.url), "utf8"));

test("cổng SPEC.disp: nhận lít + inch khối trong ngoặc; dạng khác như trước", () => {
  const ok = (v) => C.SPEC.disp.ok.test(v);
  for (const v of ["50.3 litre (3067 in.3)", "14 L (855 in³)", "19L (1150 in³)", "8.8l (537 cu. in)", "3.3l (201.4 cu in)", "4.4 liters (269 in3)", "6.69 litre (275 in.3)"]) assert.ok(ok(v), v);
  // như trước: một số, số + đơn vị
  for (const v of ["8.2", "6.44L", "418 cc", "7,5"]) assert.ok(ok(v), v);
  // không nhận: lít trong ngoặc, phẩy nghìn, phẩy thập phân kèm ngoặc, ô ghi hai lần, đơn vị khác trong ngoặc
  for (const v of ["2,301 in3 (37.7 L)", "50.3 L (3,069 in3)", "7,5 l (458 cu in)", "8.8l (537 cu. in) 8.8l (537 cu. in)", "6.7 L (6700 cc)", "1 CYLINDER, 23.7 CU. IN. (390 CC)"]) assert.ok(!ok(v), v);
});

const GENLITEC = { 98: ["KTA38-G2", "38 L (2300 in³)", 38], 107: ["NTA855-G1A", "14 L (855 in³)", 14], 289: ["KTA19-G4", "19L (1150 in³)", 19],
  309: ["NTA855-G4", "14 L (855 in³)", 14], 383: ["KTAA19-G5", "19L (1150 in³)", 19], 438: ["KTA19-G3A", "19L (1150 in³)", 19],
  456: ["NTAA855-G7", "14 L (855 in³)", 14], 501: ["NTA855-G2A", "14 L (855 in³)", 14] };

test("genlitec: 8 bảng 'Displacement | <lít> (<in³>)' → bản ghi động cơ có dung tích, spec-norm ra số lít như ghi", () => {
  const s = load("genlitec");
  const recs = C.fromSupplier(s);
  for (const [n, [model, cell, l]] of Object.entries(GENLITEC)) {
    const t = s.specTables[+n];
    assert.ok(t.rows.includes(`| Displacement | ${cell}`), `bảng #${n} có dòng nguyên văn`);
    const r = recs.filter((o) => o.table === +n && o.kind === "engine");
    assert.equal(r.length, 1, `#${n} một bản ghi động cơ`);
    assert.equal(r[0].model, model);
    const d = r[0].specs.filter((x) => x.key === "disp");
    assert.deepEqual(d.map((x) => x.value), [cell]);
    const norm = SN.normalizeRecord(r[0], t.rows).find((x) => x.key === "disp");
    assert.equal(norm.unit, "L"); assert.equal(norm.num, l); assert.deepEqual(norm.missing, []);
  }
});

test("fg-wilson: ô '8.8l (537 cu. in)' vẫn để trống (litreRound của LABEL_SPEC_SHEETS, soát #1606 A), không đổi", () => {
  const s = load("fg-wilson");
  const t = s.specTables.findIndex((x) => x.rows.includes("| Displacement | 8.8l (537 cu. in)"));
  assert.ok(t >= 0);
  const r = C.fromSupplier(s).filter((o) => o.table === t);
  assert.ok(r.length >= 1);
  assert.ok(r.every((o) => !(o.specs || []).some((x) => x.key === "disp")));
});
