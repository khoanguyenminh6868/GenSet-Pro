// node --test suppliers/tach-khoa-caterpillar.test.mjs — khoá Caterpillar C1.1 / C1.5 / C4.4 / C7.1 giữ dấu chấm (Khoa duyệt
// 01/12/2026, danh sách tường minh; báo cáo dieu-phoi\nghiem-thu\tach-khoa-caterpillar.md). Mọi ca là dòng thật trong suppliers/cn.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import "../web/catalog.js";
import { keyOf as variantKey, variantFamily } from "./engine-variant.mjs";

const C = globalThis.GenbidCatalog;
const real = (id) => JSON.parse(fs.readFileSync(new URL(`./cn/${id}.json`, import.meta.url), "utf8"));
const spec = (r, k) => (r.specs || []).find((x) => x.key === k)?.value;
const eng = (id, n) => C.fromSupplier(real(id)).filter((r) => r.kind === "engine" && r.n === n);

test("keyOf: bốn mã Caterpillar giữ dấu chấm, mọi dấu chấm khác vẫn bỏ", () => {
  const cases = [
    ["CAT C1.5", "CATC1.5"], ["CAT C15", "CATC15"], ["CAT C1.1", "CATC1.1"], ["C1.1", "C1.1"], ["C4.4", "C4.4"], ["C7.1", "C7.1"],
    ["c 1.5", "C1.5"], ["C–1.5", "C1.5"], ["CAT—C1.5", "CATC1.5"], ["CAT–C4.4", "CATC4.4"], ["C—7.1", "C7.1"], ["C–15", "C15"],["C-4.4 DITA", "C4.4DITA"], ["C7.1 ACERT", "C7.1ACERT"], ["Caterpillar C4.4", "CATERPILLARC4.4"], ["C1.5*", "C1.5"],
    // không đổi: mã hãng khác, mã Caterpillar khác danh sách, mã có chữ / số dính trước C, số thập phân dài hơn
    ["WP4.1D100E200", "WP41D100E200"], ["C13ETVP03.A363", "C13ETVP03A363"], ["DE13.5E3", "DE135E3"], ["C2.2", "C22"], ["C3.3", "C33"],
    ["C1.15", "C115"], ["XC1.5", "XC15"], ["C71", "C71"], ["C15", "C15"], ["C13", "C13"],
  ];
  for (const [m, k] of cases) assert.equal(C.keyOf(m), k, m);
  // engine-variant.mjs (gom biến thể ở config-bot) so như catalog.js
  for (const [m] of cases) assert.equal(variantKey(m), C.keyOf(m), m);
  assert.notEqual(variantFamily("CAT C1.5"), variantFamily("CAT C15"));
});

test("rise-power n108: CAT C1.5 (3 xi lanh, 1,5 L) và CAT C15 (6 xi lanh, 15,2 L) hai khoá; C1.1 / C4.4 / C7.1 giữ dấu chấm", () => {
  const r = eng("rise-power", 108);
  const byModel = (m) => r.filter((x) => x.model === m);
  assert.deepEqual(byModel("CAT C1.5").map((x) => [C.keyOf(x.model), spec(x, "cyl"), spec(x, "disp")]), [["CATC1.5", "3", "1.5"]]);
  assert.deepEqual(byModel("CAT C15").map((x) => [C.keyOf(x.model), spec(x, "cyl"), spec(x, "disp")]), [["CATC15", "6", "15.2"], ["CATC15", "6", "15.2"]]);
  assert.deepEqual([...new Set(byModel("CAT C1.1").map((x) => C.keyOf(x.model)))], ["CATC1.1"]);
  assert.deepEqual([...new Set(byModel("CAT C4.4").map((x) => C.keyOf(x.model)))], ["CATC4.4"]);
  assert.deepEqual([...new Set(byModel("CAT C7.1").map((x) => C.keyOf(x.model)))], ["CATC7.1"]);
  assert.equal(byModel("CAT C4.4").length, 6);
  assert.equal(byModel("CAT C7.1").length, 4);
});

test("cat-tianjin / caterpillar: C4.4, C7.1, C1.1 giữ dấu chấm; C15 trơn của cat-tianjin vẫn C15", () => {
  assert.deepEqual(eng("cat-tianjin", 2002).filter((x) => x.model === "C4.4").map((x) => C.keyOf(x.model)), ["C4.4"]);
  assert.deepEqual([2003, 2004].flatMap((n) => eng("cat-tianjin", n)).filter((x) => x.model === "C7.1").map((x) => C.keyOf(x.model)), ["C7.1", "C7.1"]);
  assert.deepEqual(eng("cat-tianjin", 2008).filter((x) => x.model === "C15").map((x) => C.keyOf(x.model)), ["C15"]);
  assert.deepEqual(eng("caterpillar", 2001).filter((x) => x.model === "C1.1").map((x) => C.keyOf(x.model)), ["C1.1"]);
});

test("build(): CATC15 hết trộn số của C1.5; CATC1.5 là khoá riêng", () => {
  const S = ["rise-power", "cat-tianjin", "caterpillar"].map(real);
  const b = C.build(S), e = (k) => b.engines.find((x) => x.key === k);
  const vals = (x, k) => (x.specs.find((g) => g.key === k)?.values || []).map((v) => v.value).sort();
  assert.deepEqual(e("CATC15").names, ["CAT C15"]);
  assert.deepEqual(vals(e("CATC15"), "disp"), ["15.2"]);
  assert.deepEqual(vals(e("CATC15"), "cyl"), ["6"]);
  assert.deepEqual(e("CATC1.5").names, ["CAT C1.5"]);
  assert.deepEqual(vals(e("CATC1.5"), "disp"), ["1.5"]);
  assert.deepEqual(vals(e("CATC1.5"), "cyl"), ["3"]);
  for (const k of ["CATC11", "CATC44", "CATC71", "C11", "C44", "C71"]) assert.equal(e(k), undefined, k);
  for (const k of ["CATC1.1", "CATC4.4", "CATC7.1", "C1.1", "C4.4", "C7.1"]) assert.ok(e(k), k);
});
