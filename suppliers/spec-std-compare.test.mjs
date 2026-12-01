// web/spec-std.js (cylOf / cylText, hàm trang web dùng) và phân loại so khớp cũ ↔ mới của spec-std-compare.mjs (bước 5).
import test from "node:test";
import assert from "node:assert/strict";
import { oldCylNum, oldComprNum, oldDispNum, classify, classifyCyl, compareCyl, mdOf, compare } from "./spec-std-compare.mjs";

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

// buoc-5-q2 (Khoa 30/11/2026 "gộp như em đề xuất"): tỉ số nén chỉ khác độ làm tròn gộp làm một, ĐÚNG luật của config-bot.
const comprIds = (...v) => ({ compression: v.map(([value, ids, extra]) => ({ value, suppliers: ids.length, ids, ...extra })) });
test("comprOf gộp làm tròn: số NCC = hợp id, số hiện = số chính xác nhất, bằng phiếu tính sau gộp", () => {
  // 1104C-44TAG1: "18,2 / 18,23"; NCC b ghi cả hai cách → đếm một lần.
  const c = S.comprOf(comprIds([18.2, ["a", "b"]], [18.23, ["b", "c"]], [17, ["d"]]));
  assert.deepEqual(c.values.map((v) => [v.n, v.suppliers, v.ids]), [[18.23, 3, ["a", "b", "c"]], [17, 1, ["d"]]]);
  assert.deepEqual(c.values[0].members, [{ n: 18.2, suppliers: 2 }, { n: 18.23, suppliers: 2 }]);
  assert.deepEqual(c.top, [18.23]);
  // Trước gộp: hai số bằng phiếu (2 / 2).
  assert.deepEqual(S.comprOf(comprIds([18.2, ["a", "b"]], [18.23, ["b", "c"]]), { round: false }).top, [18.2, 18.23]);
  // 13 / 13,1; 17 / 17,1; 13,9 / 14: cùng độ chính xác thì số nhiều NCC hơn, bằng nhau thì số nhỏ hơn (dispExact "min").
  assert.deepEqual(S.comprOf(comprIds([13, ["a"]], [13.1, ["b"]])).values.map((v) => [v.n, v.suppliers]), [[13.1, 2]]);
  assert.deepEqual(S.comprOf(comprIds([13.9, ["a"]], [14, ["b", "c"]])).values.map((v) => v.n), [13.9]);
  assert.deepEqual(S.comprOf(comprIds([17.31, ["a"]], [17.34, ["b", "c"]], [17.3, ["d"]])).values.map((v) => [v.n, v.suppliers]), [[17.34, 4]]);
  // Không gộp: lệch > 1 % (17 ↔ 17,3), cắt cụt.
  assert.equal(S.comprOf(comprIds([17, ["a"]], [17.3, ["b"]])).values.length, 2);
  assert.equal(S.comprOf(comprIds([16.4, ["a"]], [16, ["b"]])).values.length, 2);
  // Bắc cầu như union-find của config-bot (10.3 / 10.338 / 10.34).
  assert.deepEqual(S.comprOf(comprIds([10.3, ["a"]], [10.338, ["b"]], [10.34, ["c"]])).values.map((v) => v.n), [10.338]);
  // Sau gộp còn hai nhóm bằng phiếu → vẫn bằng phiếu.
  assert.deepEqual(S.comprOf(comprIds([17, ["a"]], [17.1, ["a"]], [16, ["b"]])).top, [16, 17.1]);
  // Giá trị một nguồn không gộp với số NCC.
  const o = S.comprOf({ compression: [{ value: 18.2, suppliers: 1, ids: ["a"] }, { value: 18.23, suppliers: 0, origin: "one-source" }] });
  assert.deepEqual(o.values.map((v) => [v.n, v.oneSource]), [[18.2, false], [18.23, true]]);
  // Bản chuẩn cũ không có ids: số lớn nhất (không cộng, không biết hợp).
  assert.equal(S.comprOf(compr([18.2, 2], [18.23, 3])).values[0].suppliers, 3);
  // groupOf ghi các cách nguồn ghi.
  assert.deepEqual(S.groupOf("compr", comprIds([18.2, ["a"]], [18.23, ["b", "c"]]), (n) => String(n).replace(".", ",")).values[0].written, [{ label: "18,2 : 1", suppliers: 1 }, { label: "18,23 : 1", suppliers: 2 }]);
});
test("một luật làm tròn: config-bot dùng đúng hàm của web/spec-std.js", async () => {
  const CB = await import("./config-bot.mjs");
  for (const [x, y] of [[14, 14.1], [13.9, 14], [17, 17.3], [21.9, 21.927], [37.88, 37.8], [4.3, 4], [10.3, 10.338], [16, 16.4]]) {
    assert.equal(CB.roundCompat(x, y), S.roundCompat(x, y), `${x} ${y}`);
    assert.equal(CB.sameCompr(x, y), S.roundCompat(x, y), `${x} ${y}`);
  }
  assert.equal(CB.dispExact({ group: [8.27, 8.3], raw: { 8.3: 3 } }, "min"), 8.27);
  assert.equal(CB.dispExact({ group: [8.071, 8.074], raw: {} }, "max"), 8.074);
});
test("ids: cùng số nhiều mục → hợp id; thiếu suppliers không thành 'chỉ một nguồn internet'; bố trí chỉ khoá của LAYOUT_VI", () => {
  const c = S.cylOf({ cylinders: [{ value: 6, suppliers: 2, ids: ["a", "b"] }, { value: 6, suppliers: 2, cond: { x: 1 }, ids: ["b", "c"] }] });
  assert.deepEqual(c.values.map((v) => [v.n, v.suppliers, v.ids]), [[6, 3, ["a", "b", "c"]]]);
  const m = S.cylOf({ cylinders: [{ value: 6 }] });
  assert.equal(m.oneOnly, false);
  assert.equal(m.values[0].unknown, true);
  assert.equal(m.values[0].oneSource, false);
  const l = S.cylOf({ cylinders: [{ value: 6, suppliers: 1 }], cyl_layout: [{ value: "constructor", suppliers: 1 }, { value: "toString", suppliers: 1 }, { value: "V", suppliers: 1 }] });
  assert.deepEqual(l.layouts.map((x) => x.value), ["V"]);
});
test("classify tỉ số nén tính sau gộp: số đầu cũ nằm trong nhóm đứng đầu không là 'số đầu khác'", () => {
  const f = comprIds([18.2, ["a"]], [18.23, ["b", "c"]]);
  assert.equal(classify("compr", old("18.2:1", "18.23:1"), f, { round: false }).kind, "dau-khac");
  const r = classify("compr", old("18.2:1", "18.23:1"), f);
  assert.equal(r.kind, "khop");
  assert.equal(r.merged, 1);
  assert.equal(classify("compr", old("13:1", "13.1:1"), comprIds([13, ["a"]], [13.1, ["b"]]), { round: false }).kind, "dau-hoa");
  assert.equal(classify("compr", old("13:1", "13.1:1"), comprIds([13, ["a"]], [13.1, ["b"]])).kind, "khop");
});

const disp = (...v) => ({ displacement: v.map(([value, ids, extra]) => ({ value, unit: "L", suppliers: ids.length, ids, ...extra })) });
test("dispOf: chỉ số lít đã chuẩn hoá; cc, thiếu đơn vị, khoảng, ghi chú thiếu không hiện", () => {
  const f = { displacement: [
    { value: 12.78, unit: "L", suppliers: 1, ids: ["a"] },
    { value: 2156, unit: "cc", suppliers: 3, ids: ["b", "c", "d"] },
    { value: 57.2, missing: ["unit"], suppliers: 2, ids: ["e", "f"] },
    { value: 13, unit: "L", missing: ["number"], suppliers: 2, ids: ["g", "h"] },
    { value: "8-9", unit: "L", suppliers: 2, ids: ["i", "j"] },
    { value: [6, 7], unit: "L", suppliers: 2, ids: ["k", "l"] },
    { value: 900, unit: "L", suppliers: 2, ids: ["m", "n"] },
  ] };
  assert.deepEqual(S.dispOf(f).values.map((v) => [v.n, v.suppliers]), [[12.78, 1]]);
  assert.equal(S.dispOf({ displacement: f.displacement.slice(1) }), null, "không còn số lít: trang giữ đường cũ");
  assert.equal(S.dispOf({}), null);
});

test("dispOf gộp làm tròn: 12,78 / 12,8; 45,8 / 45,84 / 45,842; số NCC = hợp id; bằng phiếu giữ cả", () => {
  const a = S.dispOf(disp([12.8, ["a", "b"]], [12.78, ["b", "c"]], [16.12, ["d"]]));
  assert.deepEqual(a.values.map((v) => [v.n, v.suppliers]), [[12.78, 3], [16.12, 1]]);
  assert.deepEqual(S.dispOf(disp([45.8, ["a"]], [45.84, ["b"]], [45.842, ["c"]])).values.map((v) => [v.n, v.suppliers, v.members.length]), [[45.842, 3, 3]]);
  assert.equal(S.dispOf(disp([4.4, ["a"]], [4.41, ["b"]]), { round: false }).values.length, 2);
  assert.equal(S.dispOf(disp([5.9, ["a"]], [6, ["b"]])).values.length, 2, "lệch > 1 %");
  const tie = S.groupOf("disp", disp([4.21, ["a"]], [4.84, ["b"]]), (n) => String(n).replace(".", ","));
  assert.equal(tie.text, "4,21 L / 4,84 L");
  const g = S.groupOf("disp", disp([12.8, ["a"]], [12.78, ["b"]]), (n) => String(n).replace(".", ","));
  assert.equal(g.values[0].label, "12,78 L");
  assert.deepEqual(g.values[0].written, [{ label: "12,78 L", suppliers: 1 }, { label: "12,8 L", suppliers: 1 }]);
  assert.deepEqual(S.GROUPS.disp, { part: "engine", fields: ["displacement"], has: "displacement", catKey: "disp", ids: true });
});

test("dispLeftOf: NCC thiếu đơn vị / số không đọc chắc được mà chưa tính; mỗi NCC một lần, đã tính thì không đếm", () => {
  const f = disp([12.78, ["a", "b"]]);
  f.displacement.push({ value: 12, missing: ["unit"], suppliers: 2, ids: ["b", "c"] }, { value: 13, missing: ["unit"], suppliers: 2, ids: ["c", "d"] });
  const unread = { displacement: ["a", "d", "e"] };
  assert.deepEqual(S.dispLeftOf(f, unread), { unit: 2, number: 1, other: 0 }, "c, d thiếu đơn vị; e chỉ không đọc được; a, b đã tính");
  assert.equal(S.groupOf("disp", f, String, unread).note, "Còn 2 nguồn ghi số mà bộ đọc chưa xác định được đơn vị, 1 nguồn ghi số chưa đọc chắc được, chưa tính.");
  assert.equal(S.groupOf("disp", f).note, "Còn 2 nguồn ghi số mà bộ đọc chưa xác định được đơn vị, chưa tính.");
  assert.equal(S.groupOf("disp", disp([12.78, ["a"]]), String, { displacement: ["e"] }).note, "Còn 1 nguồn ghi số chưa đọc chắc được, chưa tính.");
  // Không có gì bị bỏ, hay mọi NCC bị bỏ đều đã tính: không có dòng, nhóm y như cũ.
  assert.equal("note" in S.groupOf("disp", disp([12.78, ["a"]]), String, { displacement: ["a"] }), false);
  // Một nguồn internet thiếu đơn vị là một nguồn chưa tính.
  const o = disp([12.78, ["a"]]);
  o.displacement.push({ value: 12, missing: ["unit"], suppliers: 0, origin: "one-source" });
  assert.deepEqual(S.dispLeftOf(o), { unit: 1, number: 0, other: 0 });
  // Lý do KHÁC (hôm nay 0 ca): mục không thiếu đơn vị mà cũng không hiện (đơn vị khác L, lý do mới, số ngoài dải) không được im lặng;
  // đếm vào loại chung "nguồn khác", mỗi NCC một lần, NCC đã tính / đã ở loại khác không đếm lại.
  const x = disp([12.78, ["a"]]);
  x.displacement.push({ value: 12, unit: "L", missing: ["lydo-moi"], suppliers: 2, ids: ["a", "p", "q"] }, { value: 5000, unit: "cc", suppliers: 1, ids: ["q", "r"] },
    { value: 900, unit: "L", suppliers: 1, ids: ["s"] }, { value: 11, missing: ["unit"], suppliers: 1, ids: ["p"] }, { value: 9, unit: "L", missing: ["lydo-moi"], suppliers: 0, origin: "one-source" });
  assert.deepEqual(S.dispLeftOf(x, { displacement: ["r", "t"] }), { unit: 1, number: 2, other: 3 }, "p thiếu đơn vị; r, t không đọc được; q, s khác; a đã tính; một nguồn internet khác");
  assert.equal(S.groupOf("disp", x, String, { displacement: ["r", "t"] }).note, "Còn 1 nguồn ghi số mà bộ đọc chưa xác định được đơn vị, 2 nguồn ghi số chưa đọc chắc được, 3 nguồn khác, chưa tính.");
  assert.equal(S.dispLeftText({ unit: 0, number: 0, other: 2 }), "Còn 2 nguồn khác, chưa tính.");
  // Mục khác không có ids (bản chuẩn cũ): không đoán số.
  assert.equal(S.dispLeftOf({ displacement: [{ value: 12.78, unit: "L", suppliers: 1, ids: ["a"] }, { value: 5000, unit: "cc", suppliers: 1 }] }), null);
  // Bản chuẩn cũ không có ids: không đoán số.
  assert.equal(S.dispLeftOf({ displacement: [{ value: 12.78, unit: "L", suppliers: 1 }] }, { displacement: ["e"] }), null);
  // Không còn số lít (trang giữ đường cũ): không có dòng.
  assert.equal(S.dispLeftOf({ displacement: [{ value: 12, missing: ["unit"], suppliers: 1, ids: ["c"] }] }, unread), null);
});

test("oldDispNum đọc số lít từ chữ nguyên văn và nhãn cột", () => {
  for (const [t, l, n] of [["12.78", "Displacement (L)", 12.78], ["3,3 L", "Displacement", 3.3], ["22,921 L", "Displacement", 22.921], ["8.9L", "", 8.9],
    ["418cc", "Displacement", 0.418], ["660 cc", "", 0.66], ["50000", "cm3", 50], ["2,156", "Displacement (cc)", 2.156], ["296", "Displacement (cc)", 0.296], ["2.5 L", "cm3", 2.5],
    ["23.7 CU. IN. (390 CC)", "ENGINE DISPLACEMENT", 0.39], ["2156", "Displacement", null], ["4/16", "", null], ["8-9", "", null], ["", "", null], ["0", "", null]]) assert.equal(oldDispNum(t, l), n, `${t} ${l}`);
});

test("classify / mdOf nhóm dung tích: đọc nhãn cột, mục bị bỏ, nhóm gộp ≥ 3 số", () => {
  const og = { key: "disp", values: [{ value: "45.8", label: "Displacement (L)" }, { value: "45842", label: "cm3" }, { value: "45.84 L", label: "" }] };
  const f = disp([45.8, ["a"]], [45.842, ["b"]], [45.84, ["c"]]);
  f.displacement.push({ value: 46, missing: ["unit"], suppliers: 1, ids: ["d"] });
  const r = classify("disp", og, f);
  assert.equal(r.kind, "khop");
  assert.equal(r.skipped.length, 1);
  assert.deepEqual(r.newNums, [45.8, 45.84, 45.842]);
  assert.deepEqual(r.unread, []);
  const res = compare("disp", [{ key: "A", model: "A", suppliers: ["x"], specs: [og] }], new Map([["A", { fields: f }]]));
  const md = mdOf(res);
  assert.match(md, /Nhóm gộp từ ≥ 3 số \(gộp bắc cầu\): 1/);
  assert.match(md, /45\.8 \/ 45\.84 \/ 45\.842 → 45\.842/);
  assert.match(md, /không hiện\): 1 mục ở 1 model; 0 model/);
});

test("oldLayout đọc bố trí từ chữ cũ", async () => {
  const { oldLayout } = await import("./spec-std-compare.mjs");
  for (const [t, l] of [["12V", "V"], ["V12", "V"], ["16 cyl / 60°V", "V"], ["6L", "inline"], ["6 L", "inline"], ["6 cylinder in line", "inline"], ["6", null], ["8 L", "inline"], ["L6", "inline"], ["12缸V型", "V"]]) assert.equal(oldLayout(t), l, t);
});
