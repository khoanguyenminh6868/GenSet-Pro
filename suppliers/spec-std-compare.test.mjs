// web/spec-std.js (cylOf / cylText, hàm trang web dùng) và phân loại so khớp cũ ↔ mới của spec-std-compare.mjs (bước 5).
import test from "node:test";
import assert from "node:assert/strict";
import { oldCylNum, oldComprNum, classify, classifyCyl, compareCyl } from "./spec-std-compare.mjs";

const S = globalThis.GenbidSpecStd;
const cyl = (...v) => ({ cylinders: v.map(([value, suppliers, extra]) => ({ value, suppliers, ...extra })) });
const old = (...t) => ({ key: "cyl", values: t.map((value) => ({ value })) });

test("cylOf: gộp mục cùng số (lấy số NCC lớn nhất), bỏ số ngoài 1–40 / không nguyên, một nguồn đứng cuối", () => {
  const c = S.cylOf({ ...cyl([4, 2], [6, 3], [4, 1, { cond: { x: 1 }, missing: ["layout"] }], [7.5, 9], [0, 9], [99, 9], [8, 0, { origin: "one-source" }]),
    cyl_layout: [{ value: "V", suppliers: 2 }, { value: "khác", suppliers: 5 }] });
  assert.deepEqual(c.values.map((v) => [v.n, v.suppliers, v.oneSource]), [[6, 3, false], [4, 2, false], [8, 0, true]]);
  assert.deepEqual(c.values[1].missing, ["layout"]);
  assert.deepEqual(c.top, [6]);
  assert.deepEqual(c.layouts, [{ value: "V", vi: "chữ V", suppliers: 2, oneSource: false }]);
  assert.equal(S.cylText(c), "6", "không nối bố trí vào số");
  assert.equal(S.layoutText(c), "chữ V");
});

test("cylOf: bằng phiếu giữ cả các số; không có số thì null; chỉ một nguồn thì số đó đứng đầu", () => {
  const c = S.cylOf({ ...cyl([12, 1], [18, 1]), cyl_layout: [{ value: "V", suppliers: 1 }, { value: "inline", suppliers: 1 }] });
  assert.deepEqual(c.top, [12, 18]);
  assert.equal(S.cylText(c), "12 / 18");
  assert.equal(S.layoutText(c), "chữ V / thẳng hàng");
  assert.equal(S.cylOf({}), null);
  assert.equal(S.cylOf(cyl(["6", 3])), null, "chuỗi không phải số của bản chuẩn");
  assert.deepEqual(S.cylOf(cyl([6, 0, { origin: "one-source" }])).top, [6]);
});

test("oldCylNum đọc số xi lanh từ chữ nguyên văn", () => {
  for (const [t, n] of [["6", 6], ["6L", 6], ["V12", 12], ["12V", 12], ["6 cylinder in line", 6], ["4/16", 4], ["16 cyl / 60°V", 16], ["Inline", null], ["120", null], ["0", null]]) assert.equal(oldCylNum(t), n, t);
});

test("classifyCyl: các loại khớp / gộp / bằng phiếu / khác / thiếu / thêm / một bên", () => {
  assert.equal(classifyCyl(old("6"), cyl([6, 3])).kind, "khop");
  assert.equal(classifyCyl(old("6", "6L"), cyl([6, 4])).kind, "gop-cach-viet");
  assert.equal(classifyCyl(old("18", "12"), cyl([12, 1], [18, 1])).kind, "dau-hoa");
  assert.equal(classifyCyl(old("6", "8 L", "8"), cyl([8, 2], [6, 1])).kind, "dau-khac");
  assert.deepEqual(classifyCyl(old("6", "8"), cyl([6, 2])).lost, [8]);
  assert.equal(classifyCyl(old("6"), cyl([6, 2], [8, 1])).kind, "moi-them");
  assert.equal(classifyCyl(old("6"), {}).kind, "chi-cu");
  assert.equal(classifyCyl(null, cyl([6, 1])).kind, "chi-moi");
  assert.equal(classifyCyl(null, {}), null);
});

test("compareCyl: đếm mọi model, kể cả model bản chuẩn có mà danh mục không có", () => {
  const entries = [{ key: "A", model: "A", suppliers: ["x"], specs: [old("6")] }, { key: "B", model: "B", suppliers: ["x"], specs: [] }];
  const docs = new Map([["A", { fields: cyl([6, 1]) }], ["B", { fields: {} }], ["Z", { fields: cyl([4, 1]) }]]);
  const r = compareCyl(entries, docs);
  assert.deepEqual(r.counts, { khop: 1, "khong-co-o-danh-muc": 1 });
  assert.equal(r.rows.length, 1);
});

const compr = (...v) => ({ compression: v.map(([value, suppliers, extra]) => ({ value, suppliers, ...extra })) });
test("comprOf / comprText: số trước ':1', bằng phiếu giữ cả, ngoài 4–30 bỏ; định dạng số do trang truyền", () => {
  const c = S.comprOf(compr([17.3, 3], [16.5, 3], [17.3, 1, { cond: { x: 1 } }], [1, 9], [180, 9]));
  assert.deepEqual(c.values.map((v) => [v.n, v.suppliers]), [[16.5, 3], [17.3, 3]]);
  assert.deepEqual(c.top, [16.5, 17.3]);
  assert.equal(S.comprText(c), "16.5 : 1 / 17.3 : 1");
  assert.equal(S.comprText(c, (n) => String(n).replace(".", ",")), "16,5 : 1 / 17,3 : 1");
  assert.equal(S.comprOf({}), null);
  assert.deepEqual(S.groupOf("compr", compr([15, 2])).values.map((v) => v.label), ["15 : 1"]);
  assert.equal(S.groupOf("khac", compr([15, 2])), null);
});

test("oldComprNum đọc tỉ số nén từ chữ nguyên văn", () => {
  for (const [t, n] of [["17.3:1", 17.3], ["17,3 : 1", 17.3], ["18·2 :1", 18.2], ["15：1", 15], ["14.1 ：1", 14.1], ["17.5", 17.5], ["16.0:1", 16], ["1:17", null], ["18.2–18.3:1", 18.3], ["200", null], ["Turbo", null]]) assert.equal(oldComprNum(t), n, t);
});

test("classify nhóm tỉ số nén", () => {
  assert.equal(classify("compr", old("17.3:1", "17.3 : 1"), compr([17.3, 4])).kind, "gop-cach-viet");
  assert.equal(classify("compr", old("16.4:1", "16.0:1", "16:1"), compr([16, 2], [16.4, 1])).kind, "dau-khac");
  assert.equal(classify("compr", old("13:1"), compr([13, 1], [13.6, 1])).kind, "moi-them");
});

// Soát điều phối 30/11/2026: bố trí là trường riêng, không cho biết đi cùng số nào (ca thật trong TSV so khớp).
test("bố trí không bao giờ nối vào số xi lanh (QSK38-G4, CA6DF2D-16D, QXK60-G3, 12 ; 16 V)", () => {
  const ca = [
    [cyl([6, 2], [12, 2]), [{ value: "V", suppliers: 1 }], "6 / 12", "chữ V"],
    [cyl([4, 5], [6, 5]), [{ value: "inline", suppliers: 5 }], "4 / 6", "thẳng hàng"],
    [cyl([12, 1], [16, 1]), [{ value: "V", suppliers: 1 }], "12 / 16", "chữ V"],
    [cyl([12, 3], [16, 1]), [{ value: "V", suppliers: 1 }], "12", "chữ V"],
  ];
  for (const [f, lay, num, l] of ca) {
    const c = S.cylOf({ ...f, cyl_layout: lay });
    assert.equal(S.cylText(c), num);
    assert.equal(S.layoutText(c), l);
  }
});

test("chỉ giá trị một nguồn: oneOnly, không nói 'bằng phiếu'", () => {
  const c = S.cylOf(cyl([6, 0, { origin: "one-source" }], [8, 0, { origin: "one-source" }]));
  assert.equal(c.oneOnly, true);
  assert.deepEqual(c.top, [6, 8]);
  assert.equal(S.cylOf(cyl([6, 1], [8, 0, { origin: "one-source" }])).oneOnly, false);
});

test("oldLayout đọc bố trí từ chữ cũ", async () => {
  const { oldLayout } = await import("./spec-std-compare.mjs");
  for (const [t, l] of [["12V", "V"], ["V12", "V"], ["16 cyl / 60°V", "V"], ["6L", "inline"], ["6 L", "inline"], ["6 cylinder in line", "inline"], ["6", null], ["8 L", "inline"], ["L6", "inline"], ["12缸V型", "V"]]) assert.equal(oldLayout(t), l, t);
});
