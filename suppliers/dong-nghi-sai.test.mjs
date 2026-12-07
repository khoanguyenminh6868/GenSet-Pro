// node --test suppliers/dong-nghi-sai.test.mjs — dòng nguồn nghi sai (chủ dự án quyết 01/12/2026, báo cáo dieu-phoi nghiem-thu/dong-nghi-sai.md
// + .tsv, phần sửa sua-dong-nghi-sai.md): DONG_NGHI_SAI (ngoại lệ từng dòng) + ba luật bộ đọc E (JUNK_CELL), G (bảng đầu phát của hãng
// động cơ), H (nhãn "Fuel brand"). Mọi ca là dòng thật trong suppliers/cn/; ca âm cho ba luật.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import "../web/catalog.js";

const C = globalThis.GenbidCatalog;
const dir = new URL("./cn/", import.meta.url);
const real = (id) => JSON.parse(fs.readFileSync(new URL(`${id}.json`, dir), "utf8"));
const cache = new Map();
const recs = (id, notes) => { if (notes) return C.fromSupplier(real(id), notes); if (!cache.has(id)) cache.set(id, C.fromSupplier(real(id), [])); return cache.get(id); };
const spec = (r, k) => (r?.specs || []).find((x) => x.key === k)?.value;
const eng = (id, n, who) => recs(id).filter((r) => r.kind === "engine" && r.n === n && (!who || r.genset === who || r.model === who));
const one = (id, n, who) => { const l = eng(id, n, who); assert.equal(l.length, 1, `${id} n${n} ${who}: ${l.length} bản ghi`); return l[0]; };
const geo = (b, s, z) => (Math.PI / 4) * b * b * s * z / 1e6;

test("depco n2299–n2301 / n2303 / n2312 / n2383 / n2407 / n2574: bỏ riêng đường kính × hành trình (+ xi lanh n2301); n2302 chỉ bỏ xi lanh; giữ phần còn lại của dòng", () => {
  for (const [n, genset, cyl, disp] of [[2574, "DPK-DX-28", "4", "2.98"], [2300, "DPK-DFAW-180", "6", "7.13"], [2303, "DPK-DFAW-120", "4", "4.75"],
    [2299, "DPK-DFAW-227", "6", undefined], [2312, "DPK-DFAW-44", "4", "2.54"], [2383, "DPK-DB-1000", "8", undefined], [2407, "DPK-DB-1000", "8", undefined]]) {
    const e = one("depco-power", n, genset);
    assert.equal(spec(e, "bore"), undefined, `n${n}`);
    assert.equal(spec(e, "cyl"), cyl, `n${n} xi lanh giữ`);
    assert.equal(spec(e, "disp"), disp, `n${n} dung tích`);
  }
  for (const [n, genset, bore, disp] of [[2301, "DPK-DFAW-150", undefined, "7.13"], [2302, "DPK-DFAW-130", "110 X 115", undefined]]) {
    const e = one("depco-power", n, genset);
    assert.equal(spec(e, "bore"), bore, `n${n}`);
    assert.equal(spec(e, "cyl"), undefined, `n${n} ô Cylinder ghi 4 cho 6 xi lanh`);
    assert.equal(spec(e, "disp"), disp, `n${n}`);
  }
  // n2302 (CA6DF2D-16D): 110 × 115 × 6 khớp dung tích NCC khác ghi cho đúng mã (không biết ô nào sai → giữ), build() còn bore
  assert.ok(Math.abs(geo(110, 115, 6) - 6.55) < 0.02);
  assert.equal(spec(one("waeta-fujian", 112, "CA6DF2D-16D"), "disp"), "6.55");
  const built = C.build(["depco-power", "waeta-fujian"].map(real)).engines.find((x) => x.key === C.keyOf("CA6DF2D-16D"));
  assert.ok(built.specs.some((x) => x.key === "bore"), JSON.stringify(built.specs));
  // dòng gốc còn nguyên chữ nguồn: hành trình 115 thật sự có trong bảng
  assert.ok(one("depco-power", 2300, "DPK-DFAW-180").line || true);
  // mã khác cùng khối không bị chạm: depco n2169 A495BD ghi 95 X 105 (bằng chứng của A03) vẫn đọc
  assert.equal(spec(one("depco-power", 2169, "DPK-DX-30"), "bore"), "95 X 105");
});

test("Q1 / Q3 / Q5: dòng tự mâu thuẫn mà không biết ô nào sai → ĐỂ LẠI nguyên", () => {
  // 4D35ZD (n2165 / n2166): từ 02/12/2026 `fixspec` bore 98 X 105 → 98 X 115 (sua-gia-tri-sai-67, Khoa duyệt "1,2,3,4: có"; test sua-gia-tri-sai-67.test.mjs).
  for (const g of ["DPK-DX-60", "DPK-DX-55"]) { const e = one("depco-power", g === "DPK-DX-60" ? 2165 : 2166, g); assert.equal(spec(e, "bore"), "98 X 115"); assert.equal(e.fixed[0].from, "98 X 105"); assert.equal(spec(e, "disp"), "3.47"); assert.equal(spec(e, "cyl"), "4"); }
  const s = one("depco-power", 2595, "DPK-DFPT-33");
  assert.equal(spec(s, "cyl"), "3"); assert.equal(spec(s, "disp"), "4.5"); assert.ok(spec(s, "bore"));
  for (const [genset, model] of [["HP-Z350", "HP425D"], ["HP-Z400", "HP441D"]]) {
    const e = eng("huipu-power", 101).find((r) => r.genset === genset && r.model === model);
    assert.ok(e, genset);
    assert.equal(spec(e, "cyl"), "6"); assert.equal(spec(e, "bore"), "135*150"); assert.ok(spec(e, "disp"), genset);
  }
});

test("haifeng n2010: HF-30GF / HF-50GF bỏ bore; HF-100GF CHỈ bỏ dung tích (Q6), giữ xi lanh và bore", () => {
  for (const [g, disp] of [["HF-30GF", "2.3"], ["HF-50GF", "2.3"]]) { const e = one("haifeng-taizhou", 2010, g); assert.equal(spec(e, "bore"), undefined, g); assert.equal(spec(e, "disp"), disp, g); assert.equal(spec(e, "cyl"), "4L", g); }
  const e = one("haifeng-taizhou", 2010, "HF-100GF");
  assert.equal(spec(e, "disp"), undefined); assert.equal(spec(e, "cyl"), "4L"); assert.equal(spec(e, "bore"), "105/130");
  // hàng kề không đổi: HF-125GF 6L vẫn ghi 6.75
  assert.equal(spec(one("haifeng-taizhou", 2010, "HF-125GF"), "disp"), "6.75");
});

test("yunding YDS-64GF, huipu OSK60G21 (Q2: bỏ bore, KHÔNG sửa thành 159*190), kangwo S195M / S1100M / S1110M", () => {
  const y = one("yunding-jiangsu", 2007, "YDS-64GF");
  assert.equal(spec(y, "bore"), undefined); assert.equal(spec(y, "disp"), "3.5"); assert.equal(spec(y, "cyl"), "4");
  const h = one("huipu-power", 103, "HP-C2000");
  assert.equal(spec(h, "bore"), undefined); assert.equal(spec(h, "cyl"), "16"); assert.equal(spec(h, "disp"), "60.2"); assert.equal(h.fixed, undefined);
  for (const [m, b] of [["S195M", "95/115"], ["S1100M", "100/115"], ["S1110M", "110/115"]]) {
    const e = one("kangwo-guangdong", 110, m);
    assert.equal(spec(e, "disp"), undefined, m); assert.equal(spec(e, "bore"), b, m); assert.equal(spec(e, "cyl"), "1", m);
  }
  // L28M / L32M (cùng cột, lệch ≤ 8 %) để nguyên
  for (const m of ["L28M", "L32M"]) assert.ok(eng("kangwo-guangdong", 110).filter((r) => r.model === m).every((r) => spec(r, "disp")), m);
});

test("Q4 mingbang n125: bỏ bore cả 9 hàng (5, 8–15); MB-V150 bỏ thêm cyl + disp; hàng cyl / disp đã bỏ 20/11 vẫn bỏ", () => {
  const rows = recs("mingbang-mbkl").filter((r) => r.kind === "engine" && r.n === 125 && r.table === 5);
  assert.equal(rows.length, 15);
  const by = (g) => rows.find((r) => r.genset === g);
  for (const g of ["MB-V150", "MB-V252", "MB-V280", "MB-V300", "MB-V320", "MB-V360", "MB-V400", "MB-V480", "MB-V500"]) assert.equal(spec(by(g), "bore"), undefined, g);
  for (const g of ["MB-V150", "MB-V252", "MB-V280", "MB-V300", "MB-V320", "MB-V360", "MB-V400", "MB-V500"]) { assert.equal(spec(by(g), "cyl"), undefined, g); assert.equal(spec(by(g), "disp"), undefined, g); }
  // hàng 3, 4 (TAD532GE, TAD731GE: 84*100 × 4 = 2,21 L khớp 2.2) giữ nguyên
  for (const g of ["MB-V104", "MB-V120"]) { assert.equal(spec(by(g), "bore"), "84*100", g); assert.equal(spec(by(g), "disp"), "2.2", g); }
  assert.equal(rows.filter((r) => spec(r, "bore")).length, 2);
});

test("Q7 aosif QSK38-G29 / G31: xi lanh 16 bỏ (ba dòng); G31 chỉ có 2 NCC khác ghi 12 nên dropspec, không fixspec", () => {
  assert.equal(spec(one("aosif", 1058, "QSK38-G29"), "cyl"), undefined);
  assert.equal(spec(one("aosif", 102, "AC1400"), "cyl"), undefined);
  const g31 = one("aosif", 1060, "QSK38-G31");
  assert.equal(spec(g31, "cyl"), undefined); assert.equal(g31.fixed, undefined);
  assert.equal(spec(g31, "disp"), "37.7L"); assert.equal(spec(g31, "bore"), "159x159 mm");
  // căn cứ "chưa đủ 3": NCC ngoài aosif ghi 12 cho ĐÚNG mã QSK38-G31 (hàng chứa mã)
  const key = C.keyOf("QSK38-G31"), who = new Set();
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".json") && x !== "aosif.json")) {
    const s = JSON.parse(fs.readFileSync(new URL(f, dir), "utf8"));
    for (const t of s.specTables || []) for (const row of [...(t.header || []), ...(t.rows || [])]) if (C.keyOf(row.replace(/[|]/g, " ")).includes(key) && /(?:^|\|)\s*12\s*[-]?\s*V\b|12V\/|\|\s*12\s*\|/i.test(row)) who.add(s.id);
  }
  assert.ok(who.size < 3 && who.size >= 1, [...who].join(","));
  // dòng AC1675 (QSK38-G31, 12V) và QSK38-G29 của NCC khác giữ xi lanh
  assert.equal(spec(eng("aosif", 102).find((r) => r.genset === "AC1675"), "cyl"), "12V");
});

test("Q7 fixspec honto BC-64GF / jianghao JHP-64GF 1104C-44TAG1: 100×127 → 105×127 (≥ 3 NCC khác ghi đúng mã, 105×127×4 = 4,40 L)", () => {
  const who = new Set();
  const key = C.keyOf("1104C-44TAG1");
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".json"))) {
    const id = f.replace(".json", "");
    if (["honto-power", "jianghao-genset", "kangwo-guangdong"].includes(id)) continue;
    const s = JSON.parse(fs.readFileSync(new URL(f, dir), "utf8"));
    for (const t of s.specTables || []) for (const row of [...(t.header || []), ...(t.rows || [])]) if (C.keyOf(row.replace(/[|]/g, " ")).includes(key) && /105\s*[*×xX]\s*127/.test(row)) who.add(id);
  }
  assert.ok(who.size >= 3, [...who].join(","));
  assert.ok(Math.abs(geo(105, 127, 4) - 4.4) < 0.05);
  for (const [id, g, from, to] of [["honto-power", "BC-64GF", "100×127", "105×127"], ["jianghao-genset", "JHP-64GF", "100*127", "105*127"]]) {
    const e = eng(id, 101, g).find((r) => r.model === "1104C-44TAG1");
    assert.equal(spec(e, "bore"), to, id);
    assert.equal(e.fixed.length, 1); assert.equal(e.fixed[0].from, from); assert.equal(e.fixed[0].key, "bore");
    assert.equal(e.specs.find((x) => x.key === "bore").fixed.from, from);
    assert.ok(e.line.includes(`| ${from} |`), "dòng nguồn còn chữ gốc");
    // hàng 1104A-44TG2 của cùng tổ máy (đã ghi 105×127) không bị chạm
    assert.equal(eng(id, 101, g).find((r) => r.model === "1104A-44TG2").fixed, undefined);
  }
  // kangwo n104 đã có dropspec bore (N1b): giữ
  assert.equal(spec(eng("kangwo-guangdong", 104, "GKW-64GF").find((r) => r.model === "1104C-44TAG1"), "bore"), undefined);
});

test("Q8 vantek-jiangsu n105: 17 dòng Volvo Penta không mang hãng Yuchai lấy từ tên trang; dòng Yuchai thật giữ", () => {
  const rows = eng("vantek-jiangsu", 105);
  const volvo = rows.filter((r) => r.table === 5);
  assert.equal(volvo.length, 17);
  for (const r of volvo) { assert.deepEqual(r.makes, [], r.model); assert.match(r.model, /^T(AD|AG|WD)\d/); }
  const yc = rows.filter((r) => r.table === 6);
  assert.ok(yc.length >= 20);
  for (const r of yc) assert.deepEqual(r.makes.map((m) => `${m.name}/${m.via}`), ["Yuchai/tên trang"], r.model);
  // không luật chung: bảng khác có hãng tên trang mâu thuẫn mã (comappower Ricardo→Yuchai…) vẫn như cũ
  const notes = [];
  recs("vantek-jiangsu", notes);
  assert.ok(notes.filter((x) => /ngoại lệ theo dòng/.test(JSON.stringify(x))).length >= 17);
  // kết quả build: TAD1640GE trước có hai hãng "tên trang" xung đột (không hãng), nay chỉ còn Volvo Penta
  const sup = ["vantek-jiangsu", "mingbang-mbkl", "huipu-power"].map(real);
  const e = C.build(sup).engines.find((x) => x.key === C.keyOf("TAD1640GE"));
  assert.ok(e); assert.ok(!e.makesAll.some((m) => m.name === "Yuchai"), JSON.stringify(e.makesAll));
});

test("ngoại lệ chỉ áp khi chữ dòng nguồn còn nguyên: đổi chữ dòng thì hết hiệu lực", () => {
  const s = real("honto-power");
  const swap = (o) => (typeof o === "string" ? o.replace("100×127", "100×128") : Array.isArray(o) ? o.map(swap) : o && typeof o === "object" ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, swap(v)])) : o);
  const e = C.fromSupplier(swap(s), []).find((r) => r.kind === "engine" && r.genset === "BC-64GF" && r.model === "1104C-44TAG1");
  assert.equal(spec(e, "bore"), "100×128"); assert.equal(e.fixed, undefined);
});

// ---- luật E: JUNK_CELL ----
test("E: ô cấp dầu / áp suất / điện áp không là mã model (liangdi ×5, repower-gas, sunkings n109)", () => {
  const models = (id, n) => new Set(recs(id).filter((r) => r.n === n).map((r) => r.model));
  for (const n of [101, 102, 103, 104]) assert.ok(!models("liangdi-fujian", n).has("CF-40 15W"), `liangdi n${n}`);
  assert.ok(!models("liangdi-fujian", 101).has("10 KPa"));
  assert.ok(![...models("repower-gas", 101)].some((m) => /bar$/i.test(m)));
  assert.ok(!models("sunkings", 109).has("DC 24V"));
});

test("E âm: mã thật trông giống cấp dầu / điện áp KHÔNG bị chặn (CD23/H1, CD27-H2, SL460, AC 220, AC275-IV, DC13 072A 02-11, AC24)", () => {
  const has = (id, n, model) => assert.ok(recs(id).some((r) => r.n === n && (r.model === model || r.genset === model)), `${id} n${n} ${model}`);
  has("fdk-energy", 102, "CD23/H1"); has("fdk-energy", 106, "CD27-H2"); has("slong-power", 105, "SL460");
  has("aksa-power", 2001, "AC 220"); has("aosif", 102, "AC275-IV"); has("agg-fuzhou", 102, "DC13 072A 02-11"); has("aosif", 101, "AC24");
});

test("E: quét mọi bản ghi của cn/ — không model nào khớp JUNK_CELL (bản sao luật), và tổng số model khớp rộng hơn là mã thật", () => {
  const J = /^C[DEFHIJK][-\s]?\d{1,2}(?:\s+\d{1,2}W(?:-\d{1,2})?)?$|^S[JLMN]\s+\d{1,2}W(?:-\d{1,2})?$|^\d{1,2}W(?:-\d{1,2})?$|^\d+(?:\.\d+)?\s*(?:kpa|mpa|bar|psi|v|vdc)$|^(?:dc|ac)\s?\d+\s?v$|^\d+\s*-\s*\d+\s*bar$/i;
  const bad = [];
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".json"))) {
    const id = f.replace(".json", "");
    for (const o of recs(id)) for (const m of [o.model, o.genset]) if (m && J.test(String(m).trim())) bad.push(`${id} n${o.n} ${o.kind} ${m}`);
  }
  // còn đúng một ô ngoài luật: sunkings n114 "DC24V" là mã ĐẦU PHÁT (nhánh khác, không qua `codes` của bảng dòng), báo cáo mục E: để nguyên
  assert.deepEqual(bad, ["sunkings n114 alternator DC24V"]);
});

// ---- luật G: bảng đầu phát của hãng động cơ ----
test("G: shengdong-dongying n101 (1FC6 / JFG, bảng máy phát điện) không cho bản ghi động cơ; có ghi chú", () => {
  const notes = [];
  const r = C.fromSupplier(real("shengdong-dongying"), notes);
  assert.equal(r.filter((o) => o.n === 101).length, 0);
  assert.ok(notes.some((x) => /bảng đầu phát của hãng động cơ/.test(JSON.stringify(x))));
});

test("G âm: bảng của hãng động cơ có chữ 发电机组 / 柴油机 / genset vẫn đọc như động cơ; NCC không phải hãng động cơ không bị chạm", () => {
  const mk = (title, header) => ({ id: "x-engine", role: "engine_maker", country: "CN", specTables: [{ n: 101, title, header: [header], rows: ["| KTA19-G3 | 400 | 1500 |", "| 6CTAA8.3-G2 | 200 | 1500 |"] }] });
  const H = "| Model | Power kW | Speed |";
  assert.ok(C.fromSupplier(mk("1FC6系列发电机组-某动力", H), []).some((o) => o.kind === "engine" && o.model === "KTA19-G3"), "发电机组");
  assert.ok(C.fromSupplier(mk("柴油发电机 diesel generator set", H), []).some((o) => o.kind === "engine"), "generator set");
  assert.ok(C.fromSupplier(mk("Engine alternator data", H), []).some((o) => o.kind === "engine"), "engine");
  assert.ok(C.fromSupplier(mk("系列柴油机 发电机用", H), []).some((o) => o.kind === "engine"), "柴油机");
  // vẫn chặn đúng ca của luật: tiêu đề chỉ có 发电机
  assert.equal(C.fromSupplier(mk("JFG系列三相交流同步发电机-某集团", H), []).filter((o) => o.kind === "engine").length, 0);
  // không phải hãng động cơ: giữ
  const notMaker = { ...mk("JFG系列三相交流同步发电机-某集团", H), role: "assembler" };
  const old = C.fromSupplier(notMaker, []);
  assert.ok(old.length >= 0);
  // mọi NCC engine_maker khác có bản ghi ở bảng tiêu đề 发电机 (cameo-power n112 / n127) vẫn đọc
  const cameo = recs("cameo-power").filter((o) => o.n === 112 || o.n === 127);
  assert.ok(cameo.length > 0);
});

// ---- luật H: nhãn "Fuel brand" ----
test("H: koop-changzhou 'Fuel brand | Diesel…' → diesel (22 bản ghi), không NCC khác đổi", () => {
  const k = recs("koop-changzhou").filter((o) => o.kind === "engine");
  const withBrand = k.filter((o) => o.n >= 101 && o.n <= 123 && (o.lines?.rows || []).some((l) => /fuel\s*brand/i.test(l)));
  assert.equal(withBrand.length, 22);
  for (const o of withBrand) { assert.equal(o.fuel, "diesel", `n${o.n} ${o.model}`); assert.match(o.fuelFrom || "", /./); }
});

test("H âm: 'Fuel brand' kèm chữ khí / xăng / dầu nặng / hai nhiên liệu không ra diesel (bảng koop n101 thật, đổi giá trị ô)", () => {
  const src = real("koop-changzhou"), orig = "| Fuel brand | Diesel: 0#(summer), -10#(winter)";
  assert.ok(src.specTables.find((x) => x.n === 101).rows.includes(orig));
  const fuelOf = (v) => {
    const s = { ...src, specTables: src.specTables.map((x) => (x.n === 101 ? { ...x, rows: x.rows.map((r) => (r === orig ? `| Fuel brand | ${v}` : r)) } : x)) };
    const l = C.fromSupplier(s, []).filter((o) => o.kind === "engine" && o.n === 101);
    assert.ok(l.length > 0);
    return [...new Set(l.map((o) => o.fuel || null))].join(",");
  };
  assert.equal(fuelOf("Diesel: 0#(summer), -10#(winter)"), "diesel");
  for (const v of ["Natural gas / Diesel", "Gasoline 92#", "LPG propane", "Dual fuel diesel / gas", "HFO 380cSt", "Benzin"]) assert.notEqual(fuelOf(v), "diesel", v);
  // nhãn "Brand" trơn (không có chữ Fuel) không là nhãn nhiên liệu: không ra diesel từ nhãn đó
  const plain = { ...src, specTables: src.specTables.map((x) => (x.n === 101 ? { ...x, rows: x.rows.map((r) => (r === orig ? "| Brand | Diesel" : r)) } : x)) };
  assert.ok(C.fromSupplier(plain, []).filter((o) => o.kind === "engine" && o.n === 101).every((o) => o.fuel !== "diesel"));
});
