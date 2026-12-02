// node --test suppliers/duong-kinh-hanh-trinh-2.test.mjs — 5 câu Khoa quyết 01/12/2026 cho báo cáo duong-kinh-hanh-trinh (nhánh
// duong-kinh-hanh-trinh, báo cáo dieu-phoi nghiem-thu/duong-kinh-hanh-trinh-2.md): (1) lượt đi theo tiêu đề đọc TIẾP sau cặp đường kính ×
// hành trình, chỉ THÊM khoá chưa ai đọc; (2) inch có ghi đơn vị → mm bằng mm_from_in; (3) ô hai đơn vị "mm (in)" → phần mm như ghi;
// (4) ô gộp "xi lanh-đường kính×hành trình" khi nhãn ghi đúng thứ tự; (5) victory n114 khối chép: bỏ cả `bore`. Ca dương là dòng thật
// trong suppliers/cn (test kiểm dòng còn y chữ); ca âm dòng thật khi có, còn lại dựng (ghi rõ "dựng").
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import "../web/conversions.js";
import "../web/catalog.js";
import "../web/spec-norm.js";

const C = globalThis.GenbidCatalog, SN = globalThis.GenbidSpecNorm, CV = globalThis.GenbidConversions;
const real = (id) => JSON.parse(fs.readFileSync(new URL(`./cn/${id}.json`, import.meta.url), "utf8"));
const recs = (s, n) => C.fromSupplier(typeof s === "string" ? real(s) : s).filter((r) => r.n === n);
const spec = (r, k) => (r?.specs || []).filter((x) => x.key === k);
const hasLine = (id, n, line) => real(id).specTables.some((t) => t.n === n && [...(t.header || []), ...(t.rows || [])].includes(line));
const row = (id, n, line) => { assert.ok(hasLine(id, n, line), `${id} n${n}: dòng nguồn đổi`); const r = recs(id, n).find((x) => x.kind === "engine" && x.line === line); assert.ok(r, `${id} n${n}`); return r; };
const val = (r, k) => spec(r, k).map((x) => x.value);

test("(1) đọc tiếp sau cặp: victory n104 dầu / nước / kích thước, kente / wintpower dung tích, jichai tốc độ + dung tích", () => {
  const v = row("victory-generator", 104, "| V24L | 50 | 22 | 27.5 | 24 | 30 | 1003G | 210 | 3 | 100 | 127 | 8.1 | 21 | 2000*750*1530 | 710");
  assert.deepEqual(val(v, "oil"), ["8.1"]);
  assert.deepEqual(val(v, "coolant"), ["21"]);
  assert.deepEqual(val(v, "dims"), ["2000*750*1530"]);
  assert.deepEqual(val(v, "bore"), ["100 × 127"]);
  const k = row("kente-power", 102, "| KT-SC70 | 70/55 | 63/50 | 15.1 | SC4H95D2 | 4L | 105 | 124 | 4.3 | Elec. | 1980*880*1510 | 960");
  assert.deepEqual(val(k, "disp"), ["4.3"]); // 4 × π/4 × 105² × 124 = 4,295 L
  const w = row("wintpower", 103, "| WT-R17 | 17/13 | 15/12 | ≤247 | 4YT23-20D | 4 | 85 | 90 | 2.04 | Mechinical | 2000*950*1450 | 680");
  assert.deepEqual(val(w, "disp"), ["2.04"]);
  const j = row("jichai", 113, "| L12V200ZLT-2 | 12 cylinders V type | 200 | 255 | 1320 | 1000 | 96.1 | ≤8850 | ≤0.6 | DC24V Electric");
  assert.deepEqual(val(j, "speed"), ["1000"]);
  assert.deepEqual(val(j, "disp"), ["96.1"]);
  // 144,6 L trên động cơ không có kW tổ máy: ngoài dải `likely` (≤ 100 L) như mọi bảng, lượt đi dừng ở đó.
  const j2 = row("jichai", 113, "| L20V190ZLT-2 | 20 cylinders V type | 190 | 255 | 2200 | 1000 | 144.6 | ≤8600 | ≤0.6 | Gas");
  assert.deepEqual(val(j2, "disp"), []);
});

test("(1) ca âm: số đọc sau cặp không THAY số đã đọc ở lượt khác (kente n159 kích thước giữ nhãn 'L×W×H（MM）' có đơn vị)", () => {
  const r = row("kente-power", 159, "| KT-SC165 | 165/132 | 150/120 | 36,5 | SC7H230D2 | 6L | 105 | 124 | 6.5 | Elec. | 2460*980*1690 | 1410");
  const d = spec(r, "dims");
  assert.equal(d.length, 1);
  assert.equal(d[0].label, "L×W×H（MM）");
  assert.equal(SN.normalizeRecord(r, real("kente-power").specTables[r.table].rows).find((x) => x.key === "dims").unit, "mm");
});

// sua-1303 (soát độc lập #1303 "NÊN SỬA 3", ô giả của bản soát, dựng theo victory n104): số sau cặp chỉ giữ khi lượt đi chứng tỏ dòng
// không lệch ô (đi hết tiêu đề, dừng ở ô chữ, hoặc bảng một dòng tiêu đề và dòng đúng số ô).
test("(1) ca âm (dựng): dòng thiếu một ô sau cặp không đọc số lệch ô (oil = 21 là số nước); dòng đủ ô vẫn đọc", () => {
  const H = ["| Genset Model | Frequency (HZ) | Prime Power | Standby Power | Engine Model | Fuel consumption (g/kw.h) | NO. OF CYCLINDER | BORE (mm) | STROKE (mm) | LUB-OIL CAPACITY (L) | COOLANT CAPACITY (L) | Open type Dimensions L*W*H", "| KW | KVA | KW | KVA | (mm) | (kg)"];
  const R = "| V24L | 50 | 22 | 27.5 | 24 | 30 | 1003G | 210 | 3 | 100 | 127 | 8.1 | 21 | 2000*750*1530 | 710";
  const one = (row) => C.fromSupplier({ id: "thu-soat", country: "CN", status: "partial", names: { en: "Thu" }, specTables: [{ n: 101, title: "dựng", header: H, rows: [row] }] }).find((x) => x.kind === "engine");
  const ok = one(R);
  assert.deepEqual([val(ok, "oil"), val(ok, "coolant"), val(ok, "dims"), val(ok, "bore")], [["8.1"], ["21"], ["2000*750*1530"], ["100 × 127"]]);
  const short = one(R.replace("| 8.1 | 21 |", "| 21 |")); // thiếu ô DẦU
  assert.deepEqual(val(short, "bore"), ["100 × 127"]);
  assert.deepEqual([val(short, "oil"), val(short, "coolant"), val(short, "dims")], [[], [], []]);
  const noCool = one(R.replace("| 8.1 | 21 |", "| 8.1 |")); // thiếu ô NƯỚC: kích thước rơi dưới tiêu đề nước, không giữ gì sau cặp
  assert.deepEqual([val(noCool, "oil"), val(noCool, "coolant"), val(noCool, "dims")], [[], [], []]);
});

test("(2) mm_from_in: 1 in = 25,4 mm, đúng chữ số (5.67 in = 144.018 mm, không đuôi dấu phẩy động)", () => {
  assert.equal(CV.compute({ formula: "mm_from_in", inputs: [{ name: "L_in", value: 5.67 }] }).value, 144.018);
  assert.equal(CV.compute({ formula: "mm_from_in", inputs: [{ name: "L_in", value: 6.5 }] }).value, 165.1);
  assert.equal(CV.compute({ formula: "mm_from_in", inputs: [{ name: "L_in", value: 5 }] }).value, 127);
  assert.ok(CV.compute({ formula: "mm_from_in", inputs: [{ name: "L_in", value: -1 }] }).error);
});

test("(2) hipower 'Bore and Stroke: 5.67 x 6.5 in' → bản ghi có spec nguyên văn, spec-norm đổi sang mm", () => {
  const s = real("hipower");
  assert.ok(hasLine("hipower", 102, "Bore and Stroke: 5.67 x 6.5 in"));
  const r = recs(s, 102).find((x) => x.kind === "engine" && x.model === "TWD1683GE");
  assert.deepEqual(spec(r, "bore").map(({ label, value }) => ({ label, value })), [{ label: "Bore and Stroke", value: "5.67 x 6.5 in" }]);
  const n = SN.normalizeRecord(r, s.specTables[r.table].rows).find((x) => x.key === "bore");
  assert.deepEqual(n.bore, { bore: 144.018, stroke: 165.1 });
  assert.equal(n.unit, "mm");
  assert.deepEqual(n.conv, { formula: "mm_from_in", from: { bore: 5.67, stroke: 6.5, unit: "in" } });
  assert.deepEqual(n.missing, []);
});

test("(2) ca âm (dựng): inch KHÔNG ghi đơn vị không đoán; ô ghi in mà nhãn ghi mm không lấy đơn vị nào", () => {
  const a = SN.normalize({ key: "bore", label: "Bore x Stroke", value: "5.67 x 6.5" }, {});
  assert.deepEqual(a.bore, { bore: 5.67, stroke: 6.5 });
  assert.ok(a.missing.includes("unit"));
  assert.equal(a.conv, undefined);
  const b = SN.normalize({ key: "bore", label: "Bore x Stroke (mm)", value: "5.67 x 6.5 in" }, {});
  assert.equal(b.unit, null);
  assert.equal(b.conv, undefined);
});

test("(3) kubota 'mm (in.)': ô '87.0 x 92.4 (3.43 x 3.64)' đọc phần mm như ghi, không quy đổi", () => {
  const s = real("kubota-japan");
  assert.ok(hasLine("kubota-japan", 101, "| Bore x Stroke | mm (in.) | 87.0 x 92.4 (3.43 x 3.64)"));
  const r = recs(s, 101).find((x) => x.kind === "engine" && x.model === "D1703");
  const b = spec(r, "bore");
  assert.deepEqual(b.map(({ label, value, unitCell }) => ({ label, value, unitCell })), [{ label: "Bore x Stroke", value: "87.0 x 92.4 (3.43 x 3.64)", unitCell: "mm (in.)" }]);
  const n = SN.normalizeRecord(r, s.specTables[r.table].rows).find((x) => x.key === "bore");
  assert.deepEqual(n.bore, { bore: 87, stroke: 92.4 });
  assert.equal(n.unit, "mm");
  assert.equal(n.conv, undefined);
  // Bảng "| Bore x Stroke | mm | 67.0 x 68.0" (n112) đọc như trước.
  const z = recs(s, 112).find((x) => x.kind === "engine" && x.model === "Z482");
  assert.deepEqual(val(z, "bore"), ["67.0 x 68.0"]);
});

test("(3) agco ô thật '110 mm / 132 mm (4,33in / 5,20in)': spec-norm đọc phần mm; bảng agco n1002 không ra bản ghi nào (không đổi)", () => {
  assert.ok(hasLine("agco-power", 1002, "| Bore / stroke | 110 mm / 132 mm (4,33in / 5,20in) | 1200"));
  const n = SN.normalize({ key: "bore", label: "Bore / stroke", value: "110 mm / 132 mm (4,33in / 5,20in)" }, {});
  assert.deepEqual(n.bore, { bore: 110, stroke: 132 });
  assert.equal(n.unit, "mm");
  assert.equal(recs("agco-power", 1002).length, 0);
  // Ca âm (dựng): ô hai cặp không nói cặp trong ngoặc là inch (ô, nhãn, ô đơn vị) → không chọn, như trước.
  const x = SN.normalize({ key: "bore", label: "Bore x Stroke", value: "87.0 x 92.4 (3.43 x 3.64)" }, {});
  assert.ok(x.missing.includes("ambiguous"));
});

test("(4) ô gộp nhãn đúng thứ tự: gordon 'Cylinder- Bore×Stroke', weiman 'Cylinder *Bore*Stroke (Qty*mm*mm)', changchai '缸数-缸径x行程(mm)'", () => {
  const g = row("gordon-power", 101, "| GD-W11 | 8 | 10 | 8.8 | 11 | Y480BD | 1500 | 14 | 2.9 | 4-80×90 | 1.81 | 130×78×96 | 180×89×110");
  assert.deepEqual(spec(g, "bore").map(({ value, joinedCells }) => ({ value, joinedCells })), [{ value: "80 × 90", joinedCells: ["4-80×90"] }]);
  assert.deepEqual(val(g, "cyl"), ["4"]);
  assert.equal(spec(g, "bore")[0].comboCyl, undefined);
  const w = row("weiman-fujian", 110, "| WT-C28 | 20 | 25 | 22 | 28 | 4B3.9-G1 | 24 | 27 | 245 | 7.1 | 4×102×120 | 3.9 | 17.3:1 | N/A | More data");
  assert.deepEqual(val(w, "bore"), ["102 × 120"]);
  assert.deepEqual(val(w, "cyl"), ["4"]);
  assert.deepEqual(val(w, "disp"), ["3.9"]); // giữ như trước
  assert.ok(hasLine("changchai", 2003, "| 缸数-缸径x行程(mm) | 4-95×115 | 4-105×127"));
  const c = recs("changchai", 2003).find((x) => x.kind === "engine" && x.model === "4G33");
  assert.deepEqual(val(c, "bore"), ["95 × 115"]);
  assert.deepEqual(val(c, "cyl"), ["4"]);
});

test("(4) ca âm: nhãn không nêu số xi lanh không đọc ô gộp (cameo 'Cylinder bore x stroke' 2-88*72, koop 'Cylinder diameter*stroke' 2-80*79)", () => {
  assert.ok(hasLine("cameo-power", 124, "| Cylinder bore x stroke (mm) | 103*88 | 2-88*72 | 2-92*75 | 2-94*77 | 2-98*88"));
  const cm = recs("cameo-power", 124).find((x) => x.kind === "engine" && x.model === "2V88B");
  assert.deepEqual(val(cm, "bore"), []);
  const kp = recs("koop-changzhou", 115).find((x) => x.kind === "engine" && x.model === "KD2V80");
  assert.deepEqual(val(kp, "bore"), []);
  assert.deepEqual(val(kp, "cyl"), []);
});

test("(4) dựng: số xi lanh của ô gộp khác ô xi lanh riêng của dòng → không đọc ô gộp + note; trùng số → chỉ thêm đường kính × hành trình", () => {
  const mk = (cyl) => ({ id: "dung-thu", names: { en: "Dựng thử" }, country: "CN", sources: [{ n: 101, url: "https://example.com" }],
    specTables: [{ n: 101, title: "dựng", header: ["| Model | Engine Model | Cylinders | Cylinder- Bore×Stroke | Prime kVA"], rows: [`| GD-1 | Y480BD | ${cyl} | 4-80×90 | 10`] }] });
  const notes = [];
  const bad = C.fromSupplier(mk(6), notes).find((x) => x.kind === "engine");
  assert.deepEqual(val(bad, "cyl"), ["6"]);
  assert.deepEqual(val(bad, "bore"), []);
  assert.ok(notes.some((x) => /ô gộp xi lanh/.test(x.reason)), JSON.stringify(notes));
  const ok = C.fromSupplier(mk(4)).find((x) => x.kind === "engine");
  assert.deepEqual(val(ok, "cyl"), ["4"]);
  assert.deepEqual(val(ok, "bore"), ["80 × 90"]);
});

test("(5) victory n114 khối chép N2: không `bore` (như không dung tích); dòng WP4D66 ngoài N2 giữ 105 × 120", () => {
  const v = row("victory-generator", 114, "| V64F | 50 | 58 | 73 | 64 | 80 | WP4D100E200 | 227 | 6 | 105 | 120 | 6.25 | 10.25 | 16.8 | 24 V | 1950 x 1000 x 1450 | 1200");
  assert.deepEqual(val(v, "bore"), []);
  assert.deepEqual(val(v, "disp"), []);
  const v2 = row("victory-generator", 114, "| V350F | 50 | 320 | 400 | 350 | 438 | WP13D385E200 | 227 | 6 | 105 | 120 | 6.25 | 14 | 25.8 | 24 V | 2900 x 1100 x 1800 | 2650");
  assert.deepEqual(val(v2, "bore"), []);
  // WP4D66: từ chủ dự án quyết 01/12/2026 (nhóm 8) cũng bỏ bore: ca ở cuối tệp này.
  const k = row("victory-generator", 114, "| V45F | 50 | 40 | 50 | 45 | 56 | WP4D66E200 | 225 | 4 | 105 | 120 | 4.16 | 10.25 | 16.8 | 24 V | 1950 x 1000 x 1450 | 1020");
  assert.deepEqual(val(k, "bore"), []);
  const d = row("victory-generator", 114, "| V22F | 50 | 20 | 25 | 22 | 27.5 | D226B-3D | 239 | 3 | 105 | 120 | 3.12 | 7.75 | 15.5 | 24 V | 1650 x 900 x 1400 | 780");
  assert.deepEqual(val(d, "bore"), ["105 × 120"]);
});

// Chủ dự án quyết 01/12/2026 cho 5 nhóm "giá trị nghi sai" (báo cáo -2): ngoại lệ tường minh `dropspec`, các số khác của dòng GIỮ.
// Nhóm 1: Khoa 01/12/2026 đổi quyết định sau soát độc lập #1303: GIỮ dung tích 9.73 (gordon n101 ghi "6-126×130 | 9.73" cho đúng mã,
// luật DISP_285 không bỏ dung tích khớp đường kính NCC khác ghi) và GIỮ 136 × 130 (1 NCC ↔ 1 NCC). Không còn mục dropspec nào.
test("(nhóm 1) wintpower n103 6126-42DE / 6126-42D / 6126-68D: GIỮ dung tích 9.73, xi lanh 6 và 136 × 130", () => {
  assert.ok(hasLine("gordon-power", 101, "| GD-W250 | 180 | 225 | 200 | 250 | 6126-42DE | 1500 | 210 | 53.12 | 6-126×130 | 9.73 | 279×105×172 | 395×112×190"), "gordon n101: dòng nguồn đổi");
  for (const [g, m] of [["WT-R220", "6126-42DE"], ["WT-R250", "6126-42DE"], ["WT-R275", "6126-42DE"], ["WT-R242", "6126-68D"], ["WT-R275", "6126-42D"], ["WT-R303", "6126-42D"]]) {
    const r = recs("wintpower", 103).find((x) => x.kind === "engine" && x.genset === g && x.model === m);
    assert.ok(r, g + m);
    assert.deepEqual(val(r, "disp"), ["9.73"], g + m);
    assert.deepEqual(val(r, "cyl"), ["6"]);
    assert.deepEqual(val(r, "bore"), ["136 × 130"]);
  }
});

test("(nhóm 2) wintpower n103 4RT55-88D / 4RT55-110D: bỏ dung tích 6.49 / 6.75, giữ 4 xi lanh và 105 × 125; R6105ZDS cùng ô 6.49 GIỮ", () => {
  for (const [g, m] of [["WT-R100", "4RT55-88D"], ["WT-R110", "4RT55-110D"], ["WT-R120", "4RT55-110D"]]) {
    const r = recs("wintpower", 103).find((x) => x.kind === "engine" && x.genset === g && x.model === m);
    assert.ok(r, g + m);
    assert.deepEqual(val(r, "disp"), []);
    assert.deepEqual(val(r, "cyl"), ["4"]);
    assert.deepEqual(val(r, "bore"), ["105 × 125"]);
  }
  const keep = row("wintpower", 103, "| WT-R100 | 100/80 | 90/72 | ≤218 | R6105ZDS | 6 | 105 | 125 | 6.49 | Mechinical | 2500*980*1450 | 1050");
  assert.deepEqual(val(keep, "disp"), ["6.49"]);
});

test("(nhóm 5) jinlongteng n101 KTA38-GA ô gộp '6×159×159': bỏ xi lanh, GIỮ bore 159 × 159 và dung tích 37.8", () => {
  const r = row("jinlongteng-fujian", 101, "| JCC798 | 580 | 725 | 638 | 798 | KTA38-GA | 647 | 711 | 211 | 161 | 6×159×159 | 37.8 | 14.5:1 | 135 | 200 | JLT634B(600KW) | S5L1D-H4(600KW) | 6200*2200*2550 (No fuel tank) | 9500 | 4550*1700*2320 (No fuel tank) | 6750");
  assert.deepEqual(val(r, "cyl"), []);
  assert.deepEqual(val(r, "bore"), ["159 × 159"]);
  assert.deepEqual(val(r, "disp"), ["37.8"]);
});

test("(nhóm 6) weiman n110 QSKT19-G3 ô gộp '6×170×170': bỏ bore, GIỮ xi lanh 6 và dung tích 19.0", () => {
  const r = row("weiman-fujian", 110, "| WT-C729 | 530 | 663 | 583 | 729 | QSKT19-G3 | 574 | 634 | 206 | 139.11 | 6×170×170 | 19.0 | 16.0:1 | TC | More data");
  assert.deepEqual(val(r, "bore"), []);
  assert.deepEqual(val(r, "cyl"), ["6"]);
  assert.deepEqual(val(r, "disp"), ["19.0"]);
});

test("(nhóm 8) victory n114 ba dòng WP4D66: bỏ bore, GIỮ 4 xi lanh (disp 4.16 do #1302 quyết)", () => {
  for (const line of [
    "| V45F | 50 | 40 | 50 | 45 | 56 | WP4D66E200 | 225 | 4 | 105 | 120 | 4.16 | 10.25 | 16.8 | 24 V | 1950 x 1000 x 1450 | 1020",
    "| V55F | 50 | 50 | 63 | 55 | 69 | WP4D66E200 | 225 | 4 | 105 | 120 | 4.16 | 10.25 | 16.8 | 24 V | 1950 x 1000 x 1450 | 1020",
    "| V55F | 60 | 50 | 63 | 55 | 69 | WP4D66E201 | 225 | 4 | 105 | 120 | 4.16 | 10.25 | 16.8 | 24 V | 1950 x 1000 x 1450 | 1150"]) {
    const r = row("victory-generator", 114, line);
    assert.deepEqual(val(r, "bore"), []);
    assert.deepEqual(val(r, "cyl"), ["4"]);
    // `disp` 4.16 KHÔNG assert (điều phối 02/12/2026): #1302 bỏ số này (WP4 là 105×130 = 4,5 L); test chỉ giữ bỏ bore + 4 xi lanh.
  }
});

test("(nhóm 3, 4, 7) giữ nguyên: wintpower 6126A-260DE, N4105ZDS, 4YT23-20D vẫn có dung tích", () => {
  const w = row("wintpower", 103, "| WT-R17 | 17/13 | 15/12 | ≤247 | 4YT23-20D | 4 | 85 | 90 | 2.04 | Mechinical | 2000*950*1450 | 680");
  assert.deepEqual(val(w, "disp"), ["2.04"]);
  const g = recs("wintpower", 103).filter((x) => x.kind === "engine" && /6126A-260DE|N4105ZDS/.test(x.model || ""));
  assert.ok(g.length && g.every((x) => val(x, "disp").length === 1));
});
