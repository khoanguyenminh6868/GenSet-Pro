// node --test suppliers/dung-tich-285.test.mjs — dung tích còn nghi sai (Khoa 01/12/2026, một lượt `dropspec` từng dòng, cùng cách
// #1283): DISP_285 trong DISP_EXCEPTIONS của web/catalog.js. Báo cáo dieu-phoi nghiem-thu/dung-tich-285.md + .tsv. Mọi ca là dòng thật.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import "../web/catalog.js";

const C = globalThis.GenbidCatalog;
const real = (id) => JSON.parse(fs.readFileSync(new URL(`./cn/${id}.json`, import.meta.url), "utf8"));
const spec = (r, k) => (r?.specs || []).find((x) => x.key === k)?.value;
const eng = (s, n, notes) => C.fromSupplier(typeof s === "string" ? real(s) : s, notes).filter((r) => r.kind === "engine" && r.n === n);
const geo = (b, s, z) => (Math.PI / 4) * b * b * s * z / 1e6;
// thay MỌI chuỗi đúng bằng `from` trong hồ sơ (bảng đã lưu) bằng `to`
const swap = (o, from, to) => (typeof o === "string" ? (o === from ? to : o) : Array.isArray(o) ? o.map((x) => swap(x, from, to)) : o && typeof o === "object" ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, swap(v, from, to)])) : o);

test("N1: dung tích lệch hình học của CHÍNH dòng, không NCC khác ghi → bỏ riêng dung tích; đường kính, xi lanh giữ", () => {
  const h = eng("huipu-power", 101);
  for (const [genset, model, disp] of [["HP-Z200", "HP9D310D2", "2.88"]]) {
    const e = h.find((r) => r.genset === genset && r.model === model);
    assert.ok(e, genset);
    const cells = e.line.split("|").map((x) => x.trim());
    assert.ok(cells.includes(disp), `${model}: nguồn ghi ${disp}`);
    const [b, s] = spec(e, "bore").split("*").map(Number), z = +spec(e, "cyl");
    assert.ok(Math.abs(geo(b, s, z) - +disp) / +disp > 0.05, `${model}: tự mâu thuẫn ${geo(b, s, z).toFixed(2)}`);
    assert.equal(spec(e, "disp"), undefined, model);
  }
  // depco n2383 (bảng nhãn): 8 xi lanh × 150 × 150 = 21.21 L, ghi 31.8; NCC khác ghi 8 xi lanh (không phải ô xi lanh sai)
  const d = eng("depco-power", 2383).find((r) => r.model === "8M33G800/6");
  assert.equal(spec(d, "disp"), undefined); assert.equal(spec(d, "cyl"), "8"); assert.equal(spec(d, "bore"), undefined); // bore bỏ thêm 01/12/2026 (dong-nghi-sai B01)
});

test("N1b: dung tích của dòng khớp ≥ 2 NCC khác, đường kính của dòng sai → bỏ riêng đường kính, giữ dung tích", () => {
  const p = eng("powerpack", 190).find((r) => r.model === "404A-22G1");
  assert.equal(spec(p, "bore"), undefined); assert.equal(spec(p, "disp"), "2,216 L"); assert.equal(spec(p, "cyl"), "4");
  const s = eng("superwatt-swt", 103).find((r) => r.model === "1206D-E70TTAG1");
  assert.equal(spec(s, "bore"), undefined); assert.equal(spec(s, "disp"), "7.01 L");
  // 6LTAA9.5-G1 / G3: Khoa 24/11/2026 để nguyên (chờ tab "Giá trị nghi sai", bo-o-lech-126) → không đụng
  for (const n of [119, 145]) { const j = eng("jiuan-power", n).find((r) => r.model === "6LTAA9.5-G1"); assert.equal(spec(j, "bore"), "114 × 145mm", n); assert.equal(spec(j, "disp"), "9.5L", n); }
});

test("N2 mingbang n124: cột dung tích trượt 4 dòng → bỏ cả 11 dòng; xi lanh, đường kính giữ", () => {
  const m = eng("mingbang-mbkl", 124).filter((r) => r.table === 4);
  assert.equal(m.length, 11);
  const v = (model) => m.find((r) => r.model === model).line.split("|").map((x) => x.trim())[9];
  // quy luật: số của dòng k nằm ở dòng k + 4
  for (const [from, to] of [["S12R-PTA", "S6R2-PTA"], ["S12R-PTAA2", "S12A2-PTA"], ["S16R-PTA", "S12H-PTA"], ["S16R-PTA2", "S12R-PTA"]]) assert.ok(v(from) && v(to), `${from} ← ${to}`);
  assert.deepEqual([v("S12R-PTA"), v("S12R-PTAA2"), v("S16R-PTA"), v("S16R-PTA2")], ["30", "33.9", "37.1", "49"]);
  for (const r of m) { assert.equal(spec(r, "disp"), undefined, r.model); assert.ok(spec(r, "cyl"), r.model); }
});

test("N2 agestar: dòng trong khối lệch khác số đông → bỏ; dòng trùng số đông giữ", () => {
  for (const [n, a, b] of [[104, 4, 5], [118, 28, 29]]) {
    const e = eng("agestar", n), t = (k) => e.filter((r) => r.table === k);
    // b5/b29 mang TỪNG dòng phần bên phải của b4/b28 (đầu phát, kích thước) dù model khác
    const tail = (r) => r.line.split("|").map((x) => x.trim()).slice(-3, -1).join("|");
    const ta = t(a), tb = t(b);
    let same = 0;
    for (const r of tb) { const q = ta.find((x) => x.row === r.row); if (q && tail(q) === tail(r) && C.keyOf(q.model) !== C.keyOf(r.model)) same++; }
    assert.ok(same >= 20, `n${n}: ${same} dòng b${b} trùng phần phải của b${a} khác model`);
    const at = (tb2, row) => tb2.find((r) => r.row === row);
    assert.equal(spec(at(tb, 13), "disp"), undefined);                 // 6BTA5.9-G2 ghi 8.3
    assert.equal(spec(at(tb, 25), "disp"), undefined);                 // KTA19-G3 ghi 13
    assert.equal(spec(at(tb, 12), "disp"), "5.9");                     // 6BT5.9-G2 5.9: trùng số đông, giữ
    assert.equal(spec(at(ta, 29), "disp"), "18.9");                    // KTA19-G3 18.9: giữ
    assert.equal(spec(at(ta, 21), "disp"), undefined);                 // NTA855-G1A ghi 13 (số của 6ZTAA13; ngoài 285, cùng quy luật)
    assert.equal(spec(at(ta, 44), "disp"), undefined);                 // QSK60-G3 ghi 50.3 (số của KTA50)
  }
});

test("N2 victory n114: khối \"6 | 105 | 120 | 6.25\" từ V64F / V88F → bỏ dung tích; dòng trước khối giữ", () => {
  const v = eng("victory-generator", 114);
  for (const [t, from] of [[23, 5], [24, 5]]) {
    const rs = v.filter((r) => r.table === t);
    for (const r of rs) {
      const cells = r.line.split("|").map((x) => x.trim());
      if (r.row >= from) { assert.ok(cells.join("|").includes("6|105|120|6.25"), r.genset); assert.equal(spec(r, "disp"), undefined, r.genset); }
      // 3 dòng WP4D66 (4.16 = khối D226B nhân 4 xi lanh) đã bỏ ở cot-chep-lech (Khoa 01/12/2026), xem suppliers/cot-chep-lech.test.mjs
      else if (/^WP4D66/.test(r.model)) assert.equal(spec(r, "disp"), undefined, r.genset);
      else assert.ok(spec(r, "disp"), r.genset);
    }
  }
});

test("Không bỏ: dòng tự khớp hình học (N3), không chắc ô nào sai (N1k), sai số xi lanh (N1z), chỉ khác số đông (N3)", () => {
  const d = eng("depco-power", 2122).find((r) => r.model === "S6R-PTA");               // 170 × 220 × 6 = 29.96: tự khớp (bài học #1283)
  assert.equal(spec(d, "disp"), "29.96");
  const c = eng("depco-power", 2273).find((r) => r.model === "CURSOR13TE3A.S551");     // 12.88 khớp 1 NCC khác: không bỏ dung tích; từ 02/12/2026 bore `fixspec` 130 → 135 (sua-gia-tri-sai-67, trang chị em + powerpack)
  assert.equal(spec(c, "disp"), "12.88"); assert.equal(spec(c, "bore"), "135 X 150"); assert.equal(c.fixed[0].from, "130 X 150");
  const y = eng("yunding-jiangsu", 2008).find((r) => r.model === "WP6D152E310");       // sai xi lanh (9): ghi nhận, không sửa ở PR này
  assert.equal(spec(y, "disp"), "6.75"); assert.equal(spec(y, "cyl"), undefined); // 9 xi lanh đã bỏ ở dropspec-cyl (suppliers/dropspec-cyl.test.mjs)
  const f = eng("fukangsi-yangzhou", 2002).find((r) => r.model === "YC6TD780L-D20");   // 16.35 ↔ 152 × 180 (5 NCC): không chắc
  assert.equal(spec(f, "disp"), "16.35"); assert.ok(spec(f, "bore"));
  const b = eng("bdadl-shanghai", 128).find((r) => r.model === "6M33D506E310");        // chỉ khác số đông
  assert.equal(spec(b, "disp"), "12.5");
  const w = eng("wintpower", 111).find((r) => r.model === "6R1600G70F");
  assert.equal(spec(w, "disp"), "10.5");
  assert.equal(spec(eng("mingbang-mbkl", 126).find((r) => r.model === "1006TAG2"), "disp"), "6.0"); // cờ A: số thật
});

test("Gỡ sau soát độc lập (#1293): 29 dòng N1 đọc như main, dung tích GIỮ nguyên", () => {
  // 10 mục dung tích của dòng mới là ô đúng (đường kính × hành trình nghi sai, để lượt sau); 19 mục thiếu căn cứ
  const keep = [["depco-power", 2165, "DPK-DX-60", "4D35ZD"], ["depco-power", 2574, "DPK-DX-28", "A495BD"], ["huipu-power", 103, "HP-C2000", "OSK60G21"],
    ["kangwo-guangdong", 104, "GKW-80GF", "110AC-44TAG2"], ["yunding-jiangsu", 2007, "YDS-64GF", "4ZTAA3.5-G31"], ["haifeng-taizhou", 2010, "HF-30GF", "WP2.3D36E200"],
    ["huipu-power", 101, "HP-Z640", "HPV660D"], ["huipu-power", 104, "HP-W50", "WP4.1D50E2"], ["hanyang-weifang", 120, "HY-150GF", "R6108ZLD"]];
  for (const [id, n, g, m] of keep) {
    const e = eng(id, n).find((r) => r.genset === g && r.model === m);
    assert.ok(e, `${id} ${g}`);
    assert.ok(spec(e, "disp"), `${id} n${n} ${g}: dung tích còn`);
  }
  const v = (id, n, g, m) => spec(eng(id, n).find((r) => r.genset === g && r.model === m), "disp");
  assert.equal(v("depco-power", 2165, "DPK-DX-60", "4D35ZD"), "3.47");
  assert.equal(v("huipu-power", 103, "HP-C2000", "OSK60G21"), "60.2");
  assert.equal(v("kangwo-guangdong", 104, "GKW-80GF", "110AC-44TAG2"), "4.41");
});

test("đổi một ký tự trong dòng nguồn → ngoại lệ không còn trúng (đọc như cũ)", () => {
  const line = "| HP-Z200 | 180 | 200 | HP9D310D2 | 6 | 135*150 | 2.88 | 47.7 | 78 | 22 | 2950*980*1650 | 2050";
  const s = real("huipu-power");
  assert.ok(JSON.stringify(s).includes(JSON.stringify(line)), "dòng nguồn còn y chữ");
  const alt = swap(s, line, line.replace("| 2050", "| 2051"));
  assert.equal(spec(eng(alt, 101).find((r) => r.genset === "HP-Z200"), "disp"), "2.88");
  assert.equal(spec(eng(s, 101).find((r) => r.genset === "HP-Z200"), "disp"), undefined);
  // N2: đổi một ký tự ở dòng mingbang MB-M900 → dòng đó đọc lại 30, các dòng khác vẫn bỏ
  const ml = "| 5 | MB-M900 | 1125 | 900 | 1250 | 1000 | S12R-PTA | 12 | 30 | 170×180 | 200 | /";
  const m = real("mingbang-mbkl");
  assert.ok(JSON.stringify(m).includes(JSON.stringify(ml)));
  const m2 = eng(swap(m, ml, ml.replace("| 200 | /", "| 201 | /")), 124);
  assert.equal(spec(m2.find((r) => r.genset === "MB-M900"), "disp"), "30");
  assert.equal(spec(m2.find((r) => r.genset === "MB-M1000"), "disp"), undefined);
  // NCC khác chép đúng dòng: luật chung không đổi (ngoại lệ khoá theo NCC)
  assert.equal(spec(eng({ ...s, id: "khac" }, 101).find((r) => r.genset === "HP-Z200"), "disp"), "2.88");
});

test("mỗi mục DISP_285 trúng đúng một dòng (ghi note), không dòng nào ngoài danh sách", () => {
  const want = { agestar: 73, aosif: 2, "bdadl-shanghai": 1, "depco-power": 6, "fengfa-taizhou": 2, "fukangsi-yangzhou": 1, genlitec: 2, "haifeng-taizhou": 1,
    "hanyang-weifang": 2, "huatai-yangzhou": 1, "huipu-power": 2, "jianghao-genset": 1, "jiuan-power": 0, "kangwo-guangdong": 1, "mingbang-mbkl": 17,
    powerpack: 1, "superwatt-swt": 1, "taihai-taizhou": 2, "victory-generator": 17, "yunding-jiangsu": 2 };
  let total = 0;
  for (const [id, n] of Object.entries(want)) {
    const notes = [];
    C.fromSupplier(real(id), notes);
    // một dòng nguồn = một (n, bảng, dòng); bản ghi đầu phát cùng dòng ghi note trùng khoá đó
    const hit = new Set(notes.filter((x) => /dung-tich-285/.test(x.detail)).map((x) => `${x.n}|${x.table}|${x.row}|${x.detail.slice(0, 40)}`));
    assert.equal(hit.size, n, `${id}: số dòng trúng`);
    total += hit.size;
  }
  assert.equal(total, 135);
});
