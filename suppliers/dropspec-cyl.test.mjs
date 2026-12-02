// node --test suppliers/dropspec-cyl.test.mjs — dropspec-cyl (chủ dự án duyệt 01/12/2026, sau #1293): khối cuối ROW_EXCEPTIONS của web/catalog.js
// bỏ riêng số xi lanh của DÒNG NGUỒN ghi sai. Mọi ca là dòng thật trong suppliers/cn; các số khác của dòng GIỮ nguyên.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import "../web/catalog.js";

const C = globalThis.GenbidCatalog;
const real = (id) => JSON.parse(fs.readFileSync(new URL(`./cn/${id}.json`, import.meta.url), "utf8"));
const spec = (r, k) => (r?.specs || []).find((x) => x.key === k)?.value;
const eng = (id, n, model, genset) => C.fromSupplier(real(id)).filter((r) => r.kind === "engine" && r.n === n && r.model === model && (genset === undefined || r.genset === genset));
const keys = (r) => (r.specs || []).map((s) => s.key).sort().join(",");

test("depco n2358 BF8M1015CP-LA G1A: bỏ 6 xi lanh, giữ đường kính / dung tích; cùng model ở depco n2331 (8 xi lanh) không đổi", () => {
  const [e] = eng("depco-power", 2358, "BF8M1015CP-LA G1A");
  assert.ok(e.lines.rows.includes("| Cylinder | 6 | Cooling system | Water-cooling"));
  assert.ok(e.lines.rows.includes("Arrangement:") && e.lines.rows.includes("V8"));
  assert.equal(spec(e, "cyl"), undefined);
  assert.equal(spec(e, "bore"), "132 X 145"); assert.equal(spec(e, "disp"), "15.874");
  assert.equal(spec(eng("depco-power", 2331, "BF8M1015CP-LA G1A")[0], "cyl"), "8");
  // NCC khác ghi 8 cho đúng mã này
  for (const [id, n] of [["huatai-yangzhou", 104], ["liangzi-yangzhou", 113], ["world-power-fuzhou", 103]]) assert.match(spec(eng(id, n, "BF8M1015CP-LA G1A")[0], "cyl"), /^8/, id);
});

test("depco n2302 CA6DF2D-16D: bỏ 4 xi lanh (Arrangement 6L; waeta ghi 6 xi lanh / 6.55 L), giữ đường kính", () => {
  const [e] = eng("depco-power", 2302, "CA6DF2D-16D");
  assert.ok(e.lines.rows.includes("6L"));
  assert.equal(spec(e, "cyl"), undefined);
  assert.equal(spec(e, "bore"), "110 X 115");
  const [w] = eng("waeta-fujian", 112, "CA6DF2D-16D");
  assert.equal(spec(w, "cyl"), "6 L"); assert.equal(spec(w, "disp"), "6.55");
});

test("yunding n2008 WP6D152E310: bỏ 9 xi lanh; WP6D152E200 cùng tổ máy và NCC khác (6 xi lanh) không đổi", () => {
  const e = eng("yunding-jiangsu", 2008, "WP6D152E310", "YDW-132GF")[0];
  assert.equal(spec(e, "cyl"), undefined);
  assert.equal(spec(e, "bore"), "105*130"); assert.equal(spec(e, "disp"), "6.75");
  assert.equal(spec(eng("yunding-jiangsu", 2008, "WP6D152E200")[0], "cyl"), "6");
  assert.equal(spec(eng("hanyang-weifang", 113, "WP6D152E310")[0], "cyl"), "6");
  assert.equal(spec(eng("fukangsi-yangzhou", 2004, "WP6D152E310")[0], "cyl"), "6");
});

test("victory n114: 6 dòng WP4D100 / WP4D118 bỏ 6 xi lanh; WP4D100E200 ở NCC khác ghi 4; dòng WP6D / WP10D của khối giữ 6", () => {
  const rows = C.fromSupplier(real("victory-generator")).filter((r) => r.kind === "engine" && r.n === 114);
  const wp4 = rows.filter((r) => /^WP4D1(00|18)E20[01]$/.test(r.model));
  assert.equal(wp4.length, 6);
  for (const r of wp4) {
    assert.ok(r.line.split("|").map((x) => x.trim()).slice(8, 12).join("|") === "227|6|105|120", r.line);
    assert.equal(spec(r, "cyl"), undefined, r.genset + r.model);
  }
  const other = rows.filter((r) => !wp4.includes(r) && r.line && /\| 6 \| 105 \| 120 \|/.test(r.line));
  assert.ok(other.length > 0);
  for (const r of other) assert.equal(spec(r, "cyl"), "6", r.model);
  for (const [id, n, m] of [["huipu-power", 104, "WP4D100E200"], ["jianghao-genset", 109, "WP4D100E201"], ["jianghao-genset", 109, "WP4D118E201"], ["haifeng-taizhou", 2010, "WP4D118E200"]])
    assert.match(spec(eng(id, n, m)[0], "cyl"), /^4/, `${id} ${m}`);
});

test("genlitec n145 V1505-E2BG-CHN: 78 x 78.4 x 4 = 1.498 L (dòng ghi 3 xi lanh) → bỏ xi lanh, giữ đường kính / dung tích", () => {
  const [e] = eng("genlitec", 145, "V1505-E2BG-CHN");
  assert.ok(e.lines.rows.includes("| Cylinder Number | 3"));
  assert.equal(spec(e, "cyl"), undefined);
  assert.equal(spec(e, "bore"), "78 x 78.4mm"); assert.equal(spec(e, "disp"), "1.498L");
  assert.ok(Math.abs((Math.PI / 4) * 78 * 78 * 78.4 * 4 / 1e6 - 1.498) < 0.002);
});

test("để lại (không bỏ xi lanh): depco n2595, huipu n101 HP425D / HP441D, kangwo n110 S195M; aosif n1058 và mingbang n125 TAG732GE đã bỏ ở dong-nghi-sai (Q7 / Q4)", () => {
  assert.equal(spec(eng("aosif", 1058, "QSK38-G29")[0], "cyl"), undefined);
  assert.equal(spec(eng("depco-power", 2595, "S8000AM1.S550")[0], "cyl"), "3");
  assert.equal(spec(eng("huipu-power", 101, "HP425D")[0], "cyl"), "6");
  assert.equal(spec(eng("huipu-power", 101, "HP441D")[0], "cyl"), "6");
  assert.equal(spec(eng("kangwo-guangdong", 110, "S195M")[0], "cyl"), "1");
  assert.equal(spec(eng("mingbang-mbkl", 125, "TAG732GE")[0], "cyl"), undefined);
});

test("nguồn đổi chữ thì ngoại lệ hết hiệu lực (khớp dòng nguyên văn)", () => {
  const s = real("genlitec");
  const swap = (o) => (typeof o === "string" ? (o === "| Cylinder Number | 3" ? "| Cylinder Number | 03" : o) : Array.isArray(o) ? o.map(swap) : o && typeof o === "object" ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, swap(v)])) : o);
  const [e] = C.fromSupplier(swap(s)).filter((r) => r.kind === "engine" && r.n === 145 && r.model === "V1505-E2BG-CHN");
  assert.ok(e);
  assert.ok(keys(e).includes("cyl"));
});
