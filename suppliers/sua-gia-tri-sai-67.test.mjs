// node --test suppliers/sua-gia-tri-sai-67.test.mjs — sua-gia-tri-sai-67 (Khoa duyệt 02/12/2026 "1,2,3,4: có"; báo cáo dieu-phoi nghiem-thu/gia-tri-sai-67.md
// + sua-gia-tri-sai-67.md): 15 `fixspec` depco (3 ca Q1 + 12 ca "trang chị em" Q2), ricardo 495ZD "36/49/1500", tecgen n127 TG34YDS (COLUMN_SPAN),
// wintpower WT-YTO261 (dropspec fuel). Mọi ca là dòng thật trong suppliers/cn/.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import "../web/catalog.js";
import "../web/spec-norm.js";

const C = globalThis.GenbidCatalog;
const real = (id) => JSON.parse(fs.readFileSync(new URL(`./cn/${id}.json`, import.meta.url), "utf8"));
const spec = (r, k) => (r?.specs || []).find((x) => x.key === k)?.value;
const eng = (id, n, notes = []) => C.fromSupplier(real(id), notes).filter((r) => r.kind === "engine" && r.n === n);

// [n, genset, khoá, từ, thành, dung tích đã ghi]
const FIX = [
  [2622, "DPK-DKBT-30", "bore", "98 X 100", "98 X 110", "3.318"], [2051, "DPK-DTY-55", "bore", "105 X 120", "108 X 135", "4.95"], [2020, "DPK-DW-350", "cyl", "4", "6", "11.596"],
  [2341, "DPK-DDE-200", "cyl", "4", "6", "7.15"], [2064, "DPK-DTY-150S", "bore", "110 X 125", "105 X 125", "6.49"], [2544, "DPK-DTY-45S", "bore", "108 X 120", "105 X 120", "3.12"],
  [2621, "DPK-DKBT-33", "bore", "98 X 100", "98 X 110", "3.318"], [2265, "DPK-DKBT-28", "bore", "87 X 92.4", "83 X 92.4", "1.999"],
  [2271, "DPK-DFPT-560", "bore", "130 X 150", "135 X 150", "12.88"], [2273, "DPK-DFPT-465", "bore", "130 X 150", "135 X 150", "12.88"],
  [2274, "DPK-DFPT-420", "bore", "130 X 150", "135 X 150", "12.88"], [2272, "DPK-DFPT-530", "bore", "130 X 150", "135 X 150", "12.9"],
  [2270, "DPK-DFPT-688", "bore", "130 X 150", "141 X 170", "15.9"], [2165, "DPK-DX-60", "bore", "98 X 105", "98 X 115", "3.47"], [2166, "DPK-DX-55", "bore", "98 X 105", "98 X 115", "3.47"],
];
const geoL = (r) => { const m = String(spec(r, "bore")).match(/([\d.]+)\s*X\s*([\d.]+)/i); return (Math.PI / 4) * m[1] * m[1] * m[2] * Number(spec(r, "cyl")) / 1e6; };

test("15 fixspec depco: số đã sửa, mang dấu đã sửa, hình học khớp dung tích của chính dòng (≤ 0,3 %)", () => {
  assert.equal(FIX.length, 15);
  for (const [n, genset, key, from, to, disp] of FIX) {
    const l = eng("depco-power", n).filter((r) => r.genset === genset);
    assert.equal(l.length, 1, `n${n} ${genset}`);
    const r = l[0];
    assert.equal(spec(r, key), to, `n${n} ${key}`);
    assert.equal(r.fixed.length, 1); assert.equal(r.fixed[0].key, key); assert.equal(r.fixed[0].from, from);
    assert.match(r.fixed[0].src, /depco-power|kubota|yto|jianghao/);
    assert.equal(spec(r, "disp"), disp, `n${n} dung tích nguồn giữ`);
    assert.ok(Math.abs(geoL(r) - Number(disp)) / Number(disp) < 0.003, `n${n} hình học ${geoL(r)} ↔ ${disp}`);
  }
});

test("fixspec depco hết hiệu lực khi chữ dòng nguồn đổi (cào lại); số nguồn giữ nguyên", () => {
  const s = real("depco-power");
  for (const t of s.specTables) if (t.n === 2622) t.rows = t.rows.map((x) => x.replace("Bore and Stroke(mm) | 98 X 100", "Bore and Stroke(mm) | 98 X 101"));
  const r = C.fromSupplier(s, []).filter((x) => x.kind === "engine" && x.n === 2622)[0];
  assert.equal(spec(r, "bore"), "98 X 101"); assert.equal(r.fixed, undefined);
});

test("trang chị em depco KHÔNG đổi (n2262–n2264, n2283–n2287, n2373, n2543, n2570–n2571, n2623, n2045, n2052)", () => {
  const want = { 2264: "98 X 110", 2283: "141 X 170", 2284: "135 X 150", 2543: "108 X 135", 2570: "98 X 115", 2571: "98 X 115", 2623: "83 X 92.4", 2045: "105 X 125", 2052: "105 X 120" };
  for (const [n, b] of Object.entries(want)) for (const r of eng("depco-power", Number(n))) { assert.equal(spec(r, "bore"), b, `n${n}`); assert.equal(r.fixed, undefined, `n${n}`); }
  assert.equal(spec(eng("depco-power", 2373)[0], "cyl"), "6");
});

test("ricardo n103 495ZD '36/49/1500' dưới '(kw/rpm)': 36 kW, 1500 rpm; số giữa không vào công suất; ô ba số khác vẫn ambiguous", () => {
  const SN = globalThis.GenbidSpecNorm;
  const norm = (value) => SN.normalize({ key: "engPower", label: "Rated Power/Speed(kw/rpm)", value }, { title: "", header: [] });
  const r = norm("36/49/1500");
  assert.equal(r.num, 36); assert.equal(r.unit, "kW"); assert.equal(r.cond.rpm, 1500); assert.equal(r.cond.hp, undefined); assert.equal(r.options, undefined);
  // ô hai số (#1160) vẫn như cũ
  const two = norm("36/1500");
  assert.equal(two.num, 36); assert.equal(two.cond.rpm, 1500);
  assert.ok(norm("36/60/1500").missing.includes("ambiguous"));
});

test("tecgen n127: TG34YD + TG34YDS dùng cột 1 (Y4102D), TG41YD + TG41YDS cột 2 (Y4105D); dòng một ô giữ như cũ", () => {
  const e = eng("tecgen-fujian", 127).filter((r) => r.genset);
  const by = (g) => e.find((r) => r.genset === g);
  for (const g of ["TG34YD", "TG34YDS"]) { assert.equal(by(g).model, "Y4102D", g); assert.equal(by(g).power.prime.kVA, 31); assert.equal(by(g).power.prime.kW, 25); assert.equal(spec(by(g), "tank"), "70L"); }
  for (const g of ["TG41YD", "TG41YDS"]) { assert.equal(by(g).model, "Y4105D", g); assert.equal(by(g).power.prime.kVA, 38); assert.equal(by(g).power.prime.kW, 30); assert.equal(spec(by(g), "tank"), "90L"); }
  assert.equal(by("TG34YD").other, "TGI184S25"); assert.equal(by("TG41YDS").other, "TGI184S30");
  // dòng một ô (điện áp, pha) giữ như cũ: chỉ model đầu nhận
  assert.equal(spec(by("TG34YD"), "voltage"), "415/240V"); assert.equal(spec(by("TG34YDS"), "voltage"), undefined);
});

test("wintpower n105 WT-YTO261: bỏ riêng tiêu hao (190/248 là công suất); công suất và dòng khác giữ", () => {
  const e = eng("wintpower", 105).filter((r) => r.genset === "WT-YTO261");
  assert.equal(e.length, 1); assert.equal(spec(e[0], "fuel"), undefined); assert.equal(e[0].power.prime.kVA, 261);
  const o = eng("wintpower", 105).filter((r) => r.genset === "WT-YTO248");
  assert.ok(o.length >= 1);
});
