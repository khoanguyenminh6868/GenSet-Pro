// node --test suppliers/web-dot-6.test.mjs — web-dot-6 (đợt 6 khảo sát, trang web NCC nhỏ; báo cáo nghiem-thu/web-dot-6.md nhánh dieu-phoi):
// WEB_DOT6_DROPSPEC của web/catalog.js bỏ RIÊNG ô nén / dung tích / xi lanh mâu thuẫn mọi nguồn khác; dòng vẫn ra bản ghi, ô khác giữ.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const win = {};
for (const f of ["conversions.js", "catalog.js", "spec-norm.js"]) new Function("window", "module", fs.readFileSync(path.join(ROOT, "..", "web", f), "utf8"))(win, undefined);
const C = win.GenbidCatalog;
const cn = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", `${id}.json`), "utf8"));
const K = (s) => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");

// [NCC, n, động cơ, khoá bỏ, giá trị nguyên văn của nguồn, một khoá khác của bản ghi phải còn]
const CASES = [
  ["tecgen-fujian", 183, "YC6T600L-D22", "compr", "14:1"],
  ["tecgen-fujian", 183, "YC6T660L-D20", "compr", "14:1"],
  ["tecgen-fujian", 695, "YC6B180L-D20", "compr", "18:1"],
  ["tecgen-fujian", 159, "QSK19-G13", "compr", "15:1"],
  ["tecgen-fujian", 470, "YND490D", "disp", "2.156"],
  ["tecgen-fujian", 336, "QC480D", "disp", "1.357"],
  ["tecgen-fujian", 272, "F4L912", "disp", "3.77L"],
  ["tecgen-fujian", 573, "SC7H250D2", "compr", "17.3:1"],
  ["tecgen-fujian", 695, "YC4A180L-D20", "compr", "17:1"],
  ["tecgen-fujian", 681, "YCD4V22D-55", "disp", "2"],
  ["tecgen-fujian", 721, "MN4100ZDS-42", "disp", "4.15L"],
  ["jinlongteng-fujian", 111, "4008-30TAG3", "compr", "13.6:1"],
  ["chenxing-weifang", 171, "SC4H160D2", "compr", "17:1"],
];

test("WEB_DOT6_DROPSPEC: ô mâu thuẫn bị bỏ, bản ghi và các ô khác của dòng giữ; giá trị có nguyên văn trong tệp nguồn", () => {
  for (const [id, n, eng, key, val] of CASES) {
    const s = cn(id), notes = [];
    const recs = C.fromSupplier(s, notes).filter((o) => o.n === n && o.kind === "engine" && K(o.model) === K(eng));
    assert.ok(recs.length > 0, `${id} n${n} ${eng}: không còn bản ghi`);
    for (const o of recs) {
      assert.ok(!(o.specs || []).some((x) => x.key === key), `${id} n${n} ${eng}: còn ${key}`);
      assert.ok((o.specs || []).length > 0, `${id} n${n} ${eng}: mất hết thông số`);
    }
    assert.ok(notes.some((x) => x.n === n && /web-dot-6/.test(JSON.stringify(x))), `${id} n${n}: không ghi lý do ngoại lệ`);
    const txt = fs.readFileSync(path.join(ROOT, "sources", id, `${n}.md`), "utf8");
    assert.ok(txt.includes(val), `${id} n${n}: tệp nguồn không có "${val}"`);
  }
});

// Soát #1666 mục E (điều phối 14/12/2026): dung tích lệch 10 lần, mâu thuẫn mọi nguồn.
const CASES_E = [
  ["huipu-power", 108, "SC13G355D2", "disp", "1288"],
  ["jlmech-wuhan", 139, "12M33D1240E310", "disp", "392"],
  // Khoa duyệt 14/12/2026 câu C2: các ô mâu thuẫn mọi nguồn còn lại (mẫu).
  ["tecgen-fujian", 479, "WP10D238E200", "disp", "6.75"],
  ["tecgen-fujian", 558, "QSZ13-G10", "disp", "25.8"],
  ["tecgen-fujian", 651, "KTA38-G9", "cyl", "16V"],
  ["tecgen-fujian", 804, "1106A-70TG1", "cyl", "| Cylinder | 4"],
  ["sunkings", 316, "1706A-E93TAG2", "disp", "8.8L"],
  ["jlmech-wuhan", 110, "TAD1351GE", "disp", "7.15"],
  // Khoa duyệt 15/12/2026 câu W1 (cau-hoi/web-dot-6.md).
  ["tecgen-fujian", 242, "YND490D", "disp", "2.54L"],
];

test("WEB_DOT6_DROPSPEC soát #1666 E + câu C2: ô mâu thuẫn mọi nguồn bị bỏ, bản ghi giữ", () => {
  for (const [id, n, eng, key, val] of CASES_E) {
    const s = cn(id), notes = [];
    const recs = C.fromSupplier(s, notes).filter((o) => o.n === n && o.kind === "engine" && K(o.model) === K(eng));
    assert.ok(recs.length > 0, `${id} n${n} ${eng}: không còn bản ghi`);
    for (const o of recs) assert.ok(!(o.specs || []).some((x) => x.key === key), `${id} n${n} ${eng}: còn ${key}`);
    assert.ok(notes.some((x) => x.n === n && /soát #1666|câu C2/.test(JSON.stringify(x))), `${id} n${n}: không ghi lý do ngoại lệ`);
    assert.ok(fs.readFileSync(path.join(ROOT, "sources", id, `${n}.md`), "utf8").includes(val), `${id} n${n}: tệp nguồn không có "${val}"`);
  }
});

// WEB_DOT6_SOAT (soát #1666 / #1667): bộ đọc chung đọc lệch ở trang cào lại — bỏ / sửa bằng ngoại lệ tường minh từng dòng.
const JUNK = /rpm|dB\(A\)|Years|kW Prime|KW \(|m3\/h|mmHg|electric|A\/hr|^(Tecgen )?TGI\d|^Stamford |^(DATAKOM|DEIF) /i;
const recsOf = (id) => C.fromSupplier(cn(id));

test("WEB_DOT6_SOAT B / C / G: không còn bản ghi động cơ / đầu phát mang chữ rác, mã đầu phát, bộ điều khiển hay tên dòng", () => {
  for (const id of ["tecgen-fujian", "sunkings", "power-hf", "jlmech-wuhan"]) {
    const bad = recsOf(id).filter((o) => (o.kind === "engine" || o.kind === "alternator") && JUNK.test(o.model || "") && !(o.kind === "alternator" && /^(Tecgen )?TGI\d/i.test(o.model)));
    assert.deepEqual(bad.map((o) => `n${o.n} ${o.kind} ${o.model}`), [], id);
  }
  const gone = [["power-hf", 123, "PHF6D"], ["power-hf", 127, "PHF6113D"], ["jlmech-wuhan", 123, "9D0"], ["jlmech-wuhan", 135, "9D0"]];
  for (const [id, n, m] of gone) assert.ok(!recsOf(id).some((o) => o.n === n && o.kind === "engine" && K(o.model) === K(m)), `${id} n${n} ${m} còn`);
  // Dòng đúng cùng trang giữ: power-hf n123 R6105ZD2, tecgen n763 4YT23-20D.
  assert.ok(recsOf("power-hf").some((o) => o.n === 123 && o.kind === "engine" && o.model === "R6105ZD2"));
  assert.ok(recsOf("tecgen-fujian").some((o) => o.n === 763 && o.kind === "engine" && o.model === "4YT23-20D"));
});

test("WEB_DOT6_SOAT D: công suất trộn hai sản phẩm bị bỏ, bản ghi giữ", () => {
  const t = recsOf("tecgen-fujian");
  for (const [n, m] of [[352, "KTA50-G15X"], [657, "6LTAA8.9-G2"], [761, "WP13D440E310"], [139, "ZH4102D"]]) {
    const rs = t.filter((o) => o.n === n && o.kind === "engine" && o.model === m);
    assert.ok(rs.length > 0, `n${n} ${m}: mất bản ghi`);
    for (const o of rs) assert.equal(o.power, null, `n${n} ${m}: còn công suất`);
  }
});

test("WEB_DOT6_SOAT F: cột \"Standy Power\" là standby (giá trị giữ), không còn mức rated ở superwatt", () => {
  const s = recsOf("superwatt-power");
  assert.ok(!s.some((o) => o.power?.rated), "superwatt còn mức rated");
  const o = s.find((x) => x.n === 144 && x.genset === "SP825HV11" && x.kind === "engine");
  assert.deepEqual(o.power, { prime: { kVA: 750, kW: 600 }, standby: { kVA: 825, kW: 660 } });
});

test("soát #1667: weichai-hm n301 / n312 / n316 (tổ máy tàu, lấy lại may-tau-phan-loai) đọc đúng cột (LEAD_COL_DROP); huayuan 主要功率 = prime", () => {
  const w = recsOf("weichai-heavy-machinery");
  const t = w.filter((o) => [301, 312, 316].includes(o.n));
  assert.equal(t.length, 222, "weichai-hm n301 / n312 / n316: 19 + 186 + 17 bản ghi");
  assert.ok(!w.some((o) => o.kind === "engine" && /#/.test(o.model)), "weichai-hm còn mã động cơ có # (cột Set model đọc thành động cơ)");
  assert.ok(t.every((o) => /^C[CQ]FJ\d+J?-WM?[#*]?$/.test(o.genset)), "tổ máy phải là cột Set model");
  const o301 = t.find((o) => o.n === 301 && o.genset === "CQFJ30J-W#");
  assert.equal(o301.model, "WP4CD40E200NG");
  assert.deepEqual(o301.power, { rated: { kW: 30 } });
  assert.ok(t.every((o) => o.use === "marine"), "bản ghi trang tàu phải mang use marine");
  const h = recsOf("huayuan-weifang").find((o) => o.n === 117 && o.genset === "HY 15GF" && o.kind === "engine");
  assert.deepEqual(h.power, { standby: { kW: 16.5 }, prime: { kW: 15 } });
  for (const [id, n, m, key] of [["pulita-energy", 105, "H16V190ZLT-2", "disp"], ["chenxing-weifang", 166, "SC4H115D2", "compr"]]) {
    const rs = recsOf(id).filter((o) => o.n === n && o.kind === "engine" && o.model === m);
    assert.ok(rs.length && rs.every((o) => !(o.specs || []).some((x) => x.key === key)), `${id} n${n} ${m}: còn ${key}`);
  }
});

test("may-tau-phan-loai (Khoa 15/12 đổi ý): huayuan n119 / n121 (mục Marine Generator Set) giữ, loại tàu; n120 (\"land power station\") máy phát điện", () => {
  const h = recsOf("huayuan-weifang");
  for (const [n, k] of [[119, 2], [121, 8]]) {
    const r = h.filter((o) => o.n === n);
    assert.equal(r.length, k, `huayuan n${n}: số bản ghi`);
    assert.ok(r.every((o) => o.use === "marine"), `huayuan n${n}: phải là tàu`);
    assert.ok(fs.existsSync(path.join(ROOT, "sources", "huayuan-weifang", `${n}.md`)), `huayuan n${n}: thiếu tệp nguồn`);
  }
  const r120 = h.filter((o) => o.n === 120);
  assert.equal(r120.length, 14, "huayuan n120 phải giữ 14 bản ghi");
  assert.ok(r120.every((o) => !o.use), "huayuan n120 không rõ → máy phát điện");
});

test("WEB_DOT6_SOAT J (soát lần 2): nhãn mức sai chuyển đúng mức, giá trị kW / kVA giữ", () => {
  const sk = recsOf("sunkings"), tg = recsOf("tecgen-fujian");
  const cases = [
    [sk, 216, "SCLF1719", null, { prime: { kVA: 1563, kW: 1250 } }],
    [sk, 248, "SHX-825", null, { prime: { kVA: 750, kW: 600 } }],
    [sk, 296, "SPF1238", null, { standby: { kVA: 1238, kW: 990 } }],
    [tg, 546, null, "12M26D792E200", { standby: { kVA: 894, kW: 715 } }],
    [tg, 611, null, "1104A-44TG1", { standby: { kVA: 72, kW: 57 } }],
    [tg, 639, null, "404A-22G1", { standby: { kVA: 22, kW: 18 } }],
  ];
  for (const [rs, n, g, m, want] of cases) {
    const hit = rs.filter((o) => o.n === n && (g ? o.genset === g : o.kind === "engine" && o.model === m));
    assert.equal(hit.length, g ? 2 : 1, `n${n} ${g || m}: số bản ghi`);
    for (const o of hit) assert.deepEqual(o.power, want, `n${n} ${g || m} ${o.kind}`);
  }
});

test("Khoa 15/12 câu C3: 6 ô đường kính × hành trình chắc sai bị bỏ riêng, bản ghi và ô khác giữ", () => {
  for (const [id, n, eng, val] of [["huipu-power", 107, "18V2000G26F", "165*1920"], ["huipu-power", 108, "SC25G610D2", "135*750"], ["jlmech-wuhan", 110, "TAD1351GE", "108*130"],
    ["tecgen-fujian", 479, "WP10D238E200", "105 x 130"], ["tecgen-fujian", 263, "QSNT-G3", "114 x 135"], ["tecgen-fujian", 157, "BFM3C", "108x130"]]) {
    const notes = [];
    const rs = C.fromSupplier(cn(id), notes).filter((o) => o.n === n && o.kind === "engine" && K(o.model) === K(eng));
    assert.ok(rs.length > 0, `${id} n${n} ${eng}: mất bản ghi`);
    for (const o of rs) {
      assert.ok(!(o.specs || []).some((x) => x.key === "bore"), `${id} n${n} ${eng}: còn bore`);
      assert.ok((o.specs || []).length > 0, `${id} n${n} ${eng}: mất hết thông số`);
    }
    assert.ok(notes.some((x) => x.n === n && /câu C3/.test(JSON.stringify(x))), `${id} n${n}: không ghi lý do`);
    assert.ok(fs.readFileSync(path.join(ROOT, "sources", id, `${n}.md`), "utf8").includes(val), `${id} n${n}: tệp nguồn không có "${val}"`);
  }
});

test("Soát lần 3 M: hãng từ tên trang danh sách tecgen bỏ (M1), n689 bản ghi máy tàu ghép nhầm bỏ (M2), sunkings tên trang trái mã bỏ hãng (M3)", () => {
  const t = recsOf("tecgen-fujian"), s = recsOf("sunkings");
  for (const [n, m] of [[638, "WP13D440E310"], [734, "4M06G50/5"], [691, "6BTA5.9-G2"], [311, "JE493DB-04"], [788, "JE493DB-04"], [876, "12M26D1012E201"]]) {
    const rs = t.filter((o) => o.n === n && o.kind === "engine" && o.model === m);
    assert.ok(rs.length > 0, `tecgen n${n} ${m}: mất bản ghi`);
    for (const o of rs) assert.ok(!(o.makes || []).some((x) => x.via === "tên trang"), `tecgen n${n} ${m}: còn hãng tên trang`);
  }
  assert.ok(!t.some((o) => o.n === 689 && o.kind === "engine" && o.model === "KTA50-G15X"), "tecgen n689 KTA50-G15X còn");
  for (const [n, m] of [[188, "KT38-GA"], [277, "20V4000G23"], [324, "4016-61TRG3"]]) {
    const o = s.find((x) => x.n === n && x.kind === "engine" && x.model === m);
    assert.ok(o, `sunkings n${n} ${m}: mất bản ghi`);
    assert.deepEqual(o.makes || [], [], `sunkings n${n} ${m}: còn hãng`);
  }
  assert.deepEqual(s.find((x) => x.n === 277 && x.kind === "alternator" && x.model === "LSA52.3 L12")?.makes || [], [], "sunkings n277 LSA52.3 L12: còn hãng");
  assert.deepEqual(t.find((x) => x.n === 763 && x.kind === "engine" && x.model === "N4100ZDS42")?.makes || [], [], "tecgen n763 N4100ZDS42: còn hãng");
  // Trang sản phẩm riêng (sale-…) giữ hãng theo tên trang: tecgen n101 6BTA5.9-G2 ("… 90kw Cummins Diesel Generators …").
  assert.ok(t.some((o) => o.n === 101 && o.model === "6BTA5.9-G2" && (o.makes || []).some((x) => x.via === "tên trang" && x.name === "Cummins")), "tecgen n101 mất hãng tên trang");
});

// sua-nho-1512-3 mục 6 (Khoa duyệt 15/12/2026, câu C1 của soat-1666-1667-1717-sua.md): tecgen n795 R6105ZD giữ hãng Ricardo vì khối của chính
// sản phẩm ghi "Weifang Ricardo"; n826 R6105AZD (trang kết quả tìm "ricardo", sản phẩm không ghi hãng) vẫn không hãng tên trang.
test("tecgen n795 R6105ZD: hãng Ricardo (chữ của chính sản phẩm); n826 R6105AZD giữ như cũ", () => {
  const t = recsOf("tecgen-fujian"), src = fs.readFileSync(new URL("./sources/tecgen-fujian/795.md", import.meta.url), "utf8");
  for (const l of ["Chinese Diesel Generator 94kVA Weifang Ricardo Diesel Engine Generator Set Soundproof", "| Product: | Weifang Ricardo Generator", "| Engine Model: | R6105ZD"])
    assert.ok(src.split("\n").includes(l), l);
  const rs = t.filter((o) => o.n === 795 && o.kind === "engine" && o.model === "R6105ZD");
  assert.ok(rs.length > 0, "n795 R6105ZD mất bản ghi");
  for (const o of rs) assert.deepEqual((o.makes || []).map((m) => m.name), ["Ricardo"]);
  for (const o of t.filter((o) => o.n === 826 && o.kind === "engine" && o.model === "R6105AZD")) assert.ok(!(o.makes || []).some((x) => x.via === "tên trang"));
});

test("may-tau-phan-loai: trang tổ máy tàu power-hf n132, tecgen n142 / n838 (soát lần 2 H từng bỏ) giữ, loại tàu", () => {
  for (const [id, n, k] of [["power-hf", 132, 10], ["tecgen-fujian", 142, 1], ["tecgen-fujian", 838, 2]]) {
    const r = recsOf(id).filter((o) => o.n === n);
    assert.equal(r.length, k, `${id} n${n}: số bản ghi`);
    assert.ok(r.every((o) => o.use === "marine"), `${id} n${n}: phải là tàu`);
    assert.ok(fs.existsSync(path.join(ROOT, "sources", id, `${n}.md`)), `${id} n${n}: thiếu tệp nguồn`);
  }
});

test("WEB_DOT6_DROPSPEC chỉ đụng đúng bản ghi trong danh sách: bản ghi khác của hai NCC giữ ô cùng khoá", () => {
  for (const id of ["tecgen-fujian", "jinlongteng-fujian", "chenxing-weifang"]) {
    const listed = new Set(CASES.filter((c) => c[0] === id).map((c) => `${c[1]}|${K(c[2])}`));
    const others = C.fromSupplier(cn(id)).filter((o) => o.kind === "engine" && !listed.has(`${o.n}|${K(o.model)}`));
    assert.ok(others.some((o) => (o.specs || []).some((x) => ["compr", "disp", "cyl"].includes(x.key))), `${id}: bản ghi khác mất hết ô nén / dung tích / xi lanh`);
  }
});
