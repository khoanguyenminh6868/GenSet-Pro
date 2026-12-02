// node --test suppliers/gan-theo-vi-tri-cot.test.mjs — bảng nhãn nhiều model theo cột: gán theo VỊ TRÍ cột (Khoa 01/12/2026 Q1), không gán ô
// gộp / dòng khác số ô (Q3, phương án mặc định "không đọc"). Dòng lấy nguyên văn từ suppliers/cn; bảng giả chỉ dựng lại từ dòng nguyên văn
// hoặc dựng tay cho ca âm (bảng đang đọc đúng phải giữ nguyên).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const cn = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", id + ".json"), "utf8"));
const only = (s, n) => ({ ...s, specTables: s.specTables.filter((t) => +t.n === n) });
const recs = (id, n, notes) => C.fromSupplier(only(cn(id), n), notes).filter((o) => +o.n === n);
const spec = (o, k) => (o?.specs || []).filter((x) => x.key === k).map((x) => x.value);
const fake = (rows, extra = {}) => ({ id: "x", country: "CN", ...extra, specTables: [{ n: 101, title: "Gensets", header: [], rows }] });
const eng = (s, model) => C.fromSupplier(s).find((o) => o.kind === "engine" && o.model === model);

test("mhiet n105: mỗi động cơ nhận đúng ô của cột mình (ô 'Unit' / 'Litre' là cột đơn vị)", () => {
  const rs = recs("mhiet", 105);
  const by = Object.fromEntries(rs.filter((o) => o.kind === "engine").map((o) => [o.model, o]));
  // "| Model | Unit | SEP475 | SEP570 | SEP730 | SEP1000", "| Engine Model Name | | S6B3-PTA | S6A3-PTA | S6R-PTA | S12A2-PTA"
  // "| Rated Output at 1800rpm | kW | 343 | 410 | 544 | 679", "| Bore x Stroke | mm | 135 x 170 | 150 x 175 | 170 x 180 | 150 x 160"
  // "| Displacement | Litre | 14.60 | 18.56 | 24.51 | 33.92", "| Dry Weight | kg | 2100 | 2500 | 3900 | 5100"
  const want = {
    "S6B3-PTA": ["SEP475", 343, "135 x 170", "14.60", "2100"],
    "S6A3-PTA": ["SEP570", 410, "150 x 175", "18.56", "2500"],
    "S6R-PTA": ["SEP730", 544, "170 x 180", "24.51", "3900"],
    "S12A2-PTA": ["SEP1000", 679, "150 x 160", "33.92", "5100"],
  };
  assert.deepEqual(Object.keys(by).sort(), Object.keys(want).sort());
  for (const [m, [gs, kw, bore, disp, kg]] of Object.entries(want)) {
    assert.equal(by[m].genset, gs, m);
    assert.deepEqual(by[m].power, { rated: { kW: kw } }, m);
    assert.deepEqual(spec(by[m], "bore"), [bore], m);
    assert.deepEqual(spec(by[m], "disp"), [disp], m);
    assert.deepEqual(spec(by[m], "weight"), [kg], m);
  }
});

test("mwm n1040: V12 K1 khối lượng 11,200 (cột của nó); 'TCG 2020' đứng trên cột đơn vị không nhận số", () => {
  const rs = C.fromSupplier(cn("mwm"), []).filter((o) => +o.n === 1040);
  // "| Engine type | TCG 2020 | V12 | V12 K1 | V12 K | V12 | V16 K | V16" / "| Dry weight genset | kg | 11,200 | 11,200 | 11,700 | 11,700 | 13,300 | 13,300"
  for (const ti of [85, 87]) {
    const t = rs.filter((o) => o.table === ti && o.kind === "engine");
    const m = (x) => t.find((o) => o.model === x);
    assert.deepEqual(spec(m("V12 K1"), "weight"), ["11,200"], `bảng ${ti}`);
    assert.deepEqual(spec(m("V12 K1"), "disp"), ["53.1"], `bảng ${ti}`);
    assert.deepEqual(m("TCG 2020").specs, [], `bảng ${ti}`);
    assert.equal(m("TCG 2020").power, null, `bảng ${ti}`);
  }
  const t85 = rs.filter((o) => o.table === 85 && o.kind === "engine");
  assert.deepEqual(spec(t85.find((o) => o.model === "V12 K"), "weight"), ["11,700"]);
  assert.deepEqual(spec(t85.find((o) => o.model === "V16 K"), "weight"), ["13,300"]);
});

test("changchai n2003 (4G33): ô gộp '| 压缩比 | 18.5' và dòng ít ô hơn số model không gán; đầu phát về đúng cột", () => {
  const notes = [];
  const rs = recs("changchai", 2003, notes);
  const e = (m) => rs.find((o) => o.kind === "engine" && o.model === m);
  assert.deepEqual(spec(e("4G33"), "compr"), [], "Q3a: một ô cho sáu model");
  // '| 排量(L) | 3.26 | 4.4' hai ô cho sáu model: luật chung không đọc (Q3b); ô đầu cho 4G33 qua MERGED_CELL_TO (quyết định CHANGCHAI_COT
  // của main, Khoa 02/12/2026: chỉ model đứng đầu giữ xi lanh / đường kính × hành trình / dung tích / dầu).
  assert.deepEqual(spec(e("4G33"), "disp"), ["3.26"]);
  assert.deepEqual(spec(e("4G33"), "cyl"), ["4"]);
  assert.deepEqual(spec(e("4G33"), "oil"), ["9"]);
  for (const m of ["4G33TC", "4G33TCl", "4G33V16", "4H11", "4H11V16"]) for (const k of ["disp", "cyl", "bore", "oil"]) assert.deepEqual(spec(e(m), k), [], `${m} ${k}`);
  assert.deepEqual(spec(e("4G33"), "asp"), [], "Q3b: '| 进气方式 | 自然吸气 | 涡轮增压 | 增压中冷'");
  // "| 发电机 | 电机型号 | DAC184G | DAC184J | DAC224D | DAC224E | DAC224F | DAC274C": tiêu đề phần + nhãn rồi sáu mã (trước đây lệch một cột).
  assert.deepEqual(rs.filter((o) => o.kind === "engine").map((o) => [o.model, o.genset, o.other]), [
    ["4G33", "CC30ES", "DAC184G"], ["4G33TC", "CC40ES", "DAC184J"], ["4G33TCl", "CC50ES", "DAC224D"],
    ["4G33V16", "CC60ES", "DAC224E"], ["4H11", "CC75ES", "DAC224F"], ["4H11V16", "CC95ES", "DAC274C"]]);
  assert.deepEqual(spec(e("4G33"), "weight"), ["525"]);
  assert.deepEqual(spec(e("4H11V16"), "weight"), ["900"]);
  assert.ok(notes.some((x) => /bảng nhiều model/.test(x.reason) && x.detail === "| 压缩比 | 18.5"), "ghi note dòng không gán");
});

test("bison-zhejiang n1002: dòng động cơ '| DIESEL ENGINE | I | B5170F(E) | …' (5 ô dưới dòng model 6 cột) không ghép vào cột tổ máy", () => {
  const rs = recs("bison-zhejiang", 1002);
  for (const m of ["B5178F(E)", "B5186F(E)", "B5186FA"]) assert.equal(rs.find((o) => o.model === m), undefined, m);
});

test("ca âm: bảng cột bình thường (ô đơn vị ở cột riêng, không ô trống) đọc như trước", () => {
  const s = fake(["| Model | | GA100 | GA200 | GA300", "| Prime Power | kVA | 100 | 200 | 300", "| Engine Model | | 6BT5.9-G2 | 6CTA8.3-G2 | NTA855-G1A",
    "| Cylinders | | 6 | 6 | 6", "| Displacement | L | 5.9 | 8.3 | 14", "| Weight | kg | 1200 | 1800 | 2900"]);
  const m = (x) => eng(s, x);
  assert.equal(m("6BT5.9-G2").genset, "GA100");
  assert.deepEqual(spec(m("6CTA8.3-G2"), "disp"), ["8.3"]);
  assert.deepEqual(spec(m("NTA855-G1A"), "weight"), ["2900"]);
  assert.deepEqual(m("NTA855-G1A").power, { prime: { kVA: 300 } });
});

test("ca âm: ô đơn vị lạ ('QTY', kanpor) ở cột đơn vị: mọi cột đúng chỗ, cột đầu nay có số", () => {
  // kanpor-fuan n101: "| 机组型号 | | KPC1375 | …", "| 动力型号 | | KTA50-G3 | …", "| 缸数 | QTY | 16 | 16 | 16 | 16"
  const rs = recs("kanpor-fuan", 101).filter((o) => o.kind === "engine");
  assert.deepEqual(rs.map((o) => [o.model, o.genset, spec(o, "cyl")[0]]), [["KTA50-G3", "KPC1375", "16"], ["KTA50-G8", "KPC1500", "16"], ["KTA50-GS8", "KPC1650", "16"], ["KTA50-G9", "KPC1718", "16"]]);
});

test("ca âm: cột trống ở một model: ô trống không đẩy số của model sau sang trái", () => {
  // cameo-power n124: "| Product Dimensions(L×W×H)mm | | 1250*650*765 | … | 1250*650*770" (ô đầu trống)
  const rs = recs("cameo-power", 124).filter((o) => o.kind === "engine");
  const m = (x) => rs.find((o) => o.model === x);
  assert.deepEqual(spec(m("2V88B"), "dims"), ["1250*650*765"]);
  assert.deepEqual(spec(m("2V98FE"), "dims"), ["1250*650*770"]);
  const s = fake(["| Model | GA100 | GA200 | GA300", "| Engine Model | 4B3.9-G2 | 6BT5.9-G2 | 6CTA8.3-G2", "| Weight (kg) | | 900 | 1300"]);
  assert.deepEqual(spec(eng(s, "4B3.9-G2"), "weight"), []);
  assert.deepEqual(spec(eng(s, "6BT5.9-G2"), "weight"), ["900"]);
  assert.deepEqual(spec(eng(s, "6CTA8.3-G2"), "weight"), ["1300"]);
});

test("ca âm: tiêu đề nhóm ở ô đầu ('| Engine | Engine Model | …') vẫn đọc đúng cột", () => {
  // victory-generator: "| Generator | Model : | LPG2500 | LPG6500 | LPG11000", "| Engine | Engine Model | LPG210 | LPG420 | LPG620"
  const s = fake(["| Generator | Model : | LPG2500 | LPG6500 | LPG11000", "| Frequency (Hz) | 50 | 50 | 50", "| Rated.AC output (KVA) | 2.0 | 5.0 | 8.5",
    "| Engine | Engine Model | LPG210 | LPG420 | LPG620", "| Displacement (cc) | 208 | 389 | 614"]);
  assert.deepEqual(eng(s, "LPG420").power, { rated: { kVA: 5 } });
  assert.deepEqual(spec(eng(s, "LPG620"), "disp"), ["614"]);
});

test("ca âm: tờ một tổ máy có hai biến thể trên dòng model (genlitec 'GPC150S5 | GPC150D5') giữ cách đọc cũ (không strict)", () => {
  const rs = recs("genlitec", 1001).filter((o) => o.kind === "engine");
  assert.equal(rs.length, 1);
  assert.equal(rs[0].model, "6BTAA5.9-G12");
  assert.equal(rs[0].genset, "GPC150S5");
  assert.deepEqual(spec(rs[0], "disp"), ["5.9"]);
});

test("ca âm: dòng hai cặp nhãn | giá trị (tecgen n125) không bị cắt ô", () => {
  const rs = recs("tecgen-fujian", 125).filter((o) => o.kind === "engine");
  assert.deepEqual(spec(rs[0], "cooling"), ["Water Cooled"]);
});

// gan-theo-vi-tri-cot-2 (Khoa 02/12/2026 K1): ô gộp không gán theo luật chung; MERGED_CELL_TO là danh sách tường minh NCC + n + dòng nguyên văn + model.
test("yunnei n104 / n106: ô gộp đường kính × hành trình / dung tích chỉ về model cột đầu (ngoại lệ tường minh), model khác không nhận", () => {
  const notes = [];
  for (const [n, first, others, bore, disp] of [[104, "YN25PLUS", ["YN25PLUS160", "YN25PLUS170"], "90×98.2", "2.499"], [106, "D30TCIF", ["D30TCIF-180", "D30TCIF200"], "95×105", "2.977"]]) {
    const rs = recs("yunnei-power", n, notes).filter((o) => o.kind === "engine");
    const by = Object.fromEntries(rs.map((o) => [o.model, o]));
    assert.deepEqual(spec(by[first], "bore"), [bore], first);
    assert.deepEqual(spec(by[first], "disp"), [disp], first);
    for (const m of others) { assert.ok(by[m], m); assert.deepEqual(spec(by[m], "bore"), [], m); assert.deepEqual(spec(by[m], "disp"), [], m); }
  }
  assert.equal(notes.filter((x) => x.reason === "ngoại lệ ô gộp").length, 4);
});

test("ca âm: dòng ô gộp khác chữ nguyên văn (nguồn đổi) không được ngoại lệ, vẫn không đọc", () => {
  const s = cn("yunnei-power"), t = s.specTables.find((x) => +x.n === 104);
  const t2 = { ...t, header: t.header.map((l) => (l.startsWith("| 排量") ? "| 排量（L） | 2.50" : l)) };
  const rs = C.fromSupplier({ ...s, specTables: [t2] }).filter((o) => o.kind === "engine");
  for (const o of rs) assert.deepEqual(spec(o, "disp"), [], o.model);
  assert.deepEqual(spec(rs.find((o) => o.model === "YN25PLUS"), "bore"), ["90×98.2"]);
});

test("ca âm: dòng ô gộp cùng chữ ở NCC khác không được ngoại lệ", () => {
  const t = cn("yunnei-power").specTables.find((x) => +x.n === 104);
  const rs = C.fromSupplier({ id: "x", country: "CN", role: "engine_maker", specTables: [t] }).filter((o) => o.kind === "engine");
  for (const o of rs) { assert.deepEqual(spec(o, "disp"), [], o.model); assert.deepEqual(spec(o, "bore"), [], o.model); }
});
