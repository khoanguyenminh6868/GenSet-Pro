// Probe soát #1339 lần 4: node probe4.mjs <worktree> out.tsv. Ca MỚI, khác kiểu lần 3: thứ tự chữ đảo, chữ hoa, khoảng trắng lạ,
// đơn vị khác hệ, hai yêu cầu trong một câu, số âm / 0, đơn vị thiếu, khoảng đảo, dấu lạ, biên làm tròn, đơn vị mục NCC lệch.
// out: K (confirm, khớp) | D (KHÁC) | N (chỉ ghi chú). truth: yes | no | amb. Sai: K khi truth≠yes; D khi truth≠no.
import { pathToFileURL } from "node:url";
import path from "node:path";
import fs from "node:fs";
const wt = process.argv[2];
const { stdOtherChecks } = await import(pathToFileURL(path.join(wt, "suppliers/config-bot.mjs")).href);

const ITEM = { speed: "Tốc độ quay", oil_capacity: "Dung tích dầu bôi trơn", displacement: "Dung tích xi lanh", compression: "Tỷ số nén", cylinders: "Số xi lanh", bore_stroke: "Đường kính x hành trình", coolant_capacity: "Dung tích nước làm mát" };
function run(code, req, items) {
  const other = { X1: { [code]: items.map((it) => ({ ...it, ids: it.ids || ["ncc-khac"] })) } };
  const c = { engine: { model: "X1" }, suppliers: [{ supplierId: "own" }], checks: [{ item: ITEM[code], code, part: "engine", status: "unclear", offered: "Nguồn chưa ghi", requirement: req }] };
  const x = stdOtherChecks(c, [], other).checks[0];
  if (!["unclear", "confirm"].includes(x.status)) return "STATUS:" + x.status;
  if (x.status === "confirm") return /khớp yêu cầu HSMT/.test(x.note) ? "K" : "K?";
  return /KHÁC yêu cầu HSMT/.test(x.note) ? "D" : "N";
}
const cases = [];
const add = (group, code, req, items, truth) => cases.push({ group, code, req, items, truth });
const yn = (b) => (b ? "yes" : "no");
const T = {
  eq: (n) => (v) => yn(v === n), ge: (n) => (v) => yn(v >= n), le: (n) => (v) => yn(v <= n), gt: (n) => (v) => yn(v > n), lt: (n) => (v) => yn(v < n),
  rg: (a, b) => (v) => yn(v >= Math.min(a, b) && v <= Math.max(a, b)), amb: () => () => "amb",
};
const VALS = { speed: [1500, 1650, 1800, 1200, 0], oil_capacity: [4.5, 6, 4, 0], displacement: [12.7, 12, 15], coolant_capacity: [20, 25, 18], compression: [16.5, 17, 16], cylinders: [4, 6, 8, 12] };
const UNIT = { speed: "rpm", oil_capacity: "L", displacement: "L", coolant_capacity: "L" };
const one = (code, v, extra = {}) => [{ value: v, ...(UNIT[code] ? { unit: UNIT[code] } : {}), ...extra }];
const addV = (group, code, req, tf, vals = VALS[code]) => { for (const v of vals) add(group, code, req, one(code, v), tf(v)); };

// ---- 1. Dạng trắng hợp lệ × biến đổi chữ hoa / khoảng trắng lạ (sự thật theo phép so) ----
const WS = [[" ", "space"], [" ", "nbsp"], [" ", "thin"], [" ", "nnbsp"], ["　", "ideo"], ["\t", "tab"], ["\n", "newline"], ["  ", "2space"], ["​", "zwsp"], ["", "none"]];
const BASE = [
  ["speed", "1500 v/p", T.eq(1500)], ["speed", "≥ 1500 vòng/phút", T.ge(1500)], ["speed", "tối thiểu 1500 rpm", T.ge(1500)], ["speed", "không vượt quá 1800 v/p", T.le(1800)],
  ["speed", "từ 1500 đến 1800 v/p", T.rg(1500, 1800)], ["speed", "không nhỏ hơn 1.500 v/p", T.ge(1500)], ["speed", "tối đa 1 500 v/ph", T.le(1500)],
  ["oil_capacity", "4,5 lít", T.eq(4.5)], ["oil_capacity", "≤ 6 L", T.le(6)], ["oil_capacity", "không thấp hơn 4,5 lít", T.ge(4.5)], ["oil_capacity", "từ 4 đến 6 lít", T.rg(4, 6)],
  ["compression", "16,5:1", T.eq(16.5)], ["compression", "≥ 16,5 : 1", T.ge(16.5)], ["compression", "không lớn hơn 17:1", T.le(17)], ["compression", "16 - 17:1", T.rg(16, 17)],
  ["cylinders", "6 xi lanh", T.eq(6)], ["cylinders", "tối thiểu 6 xi lanh", T.ge(6)], ["cylinders", "4 - 8 xi lanh", T.rg(4, 8)],
  ["displacement", "12,7 lít", T.eq(12.7)], ["coolant_capacity", "≥ 20 lít", T.ge(20)],
];
const up = (s) => s.toUpperCase(), title = (s) => s.replace(/(^|\s)(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
for (const [code, req, tf] of BASE) {
  for (const [ws, wn] of WS) addV(`ws-${wn}`, code, req.replace(/ /g, ws), tf);
  addV("upper", code, up(req), tf); addV("title", code, title(req), tf);
  addV("nfd", code, req.normalize("NFD"), tf); addV("pad", code, `  ${req}  `, tf);
}
// ---- 2. Thứ tự chữ đảo / nhãn / chú thích (ngoài danh sách trắng → mong N; sự thật theo nghĩa) ----
const REORDER = [
  ["speed", "1500 v/p tối thiểu", T.ge(1500)], ["speed", "1500 v/p là tối thiểu", T.ge(1500)], ["speed", "1500 v/p tối đa", T.le(1500)], ["speed", "1500 v/p (tối đa)", T.le(1500)],
  ["speed", "tối thiểu là 1500 v/p", T.ge(1500)], ["speed", "Tốc độ quay: 1500 v/p", T.eq(1500)], ["speed", "Yêu cầu: ≥ 1500 v/p", T.ge(1500)], ["speed", "v/p: 1500", T.eq(1500)],
  ["speed", "rpm 1500", T.eq(1500)], ["speed", "1500 v/p định mức", T.eq(1500)], ["speed", "1500 v/p.", T.eq(1500)], ["speed", "1500 v/p;", T.eq(1500)], ["speed", "- 1500 v/p", T.eq(1500)],
  ["speed", "• ≥ 1500 v/p", T.ge(1500)], ["speed", "1500 v/p *", T.eq(1500)], ["speed", "1500 v/p (danh định)", T.eq(1500)], ["speed", "nhỏ hơn 1500 v/p không được", T.ge(1500)],
  ["speed", "1500 ≤ n", T.ge(1500)], ["speed", "n ≥ 1500 v/p", T.ge(1500)], ["speed", "1500 ≤", T.amb()], ["speed", "1500 v/p ≥", T.amb()], ["speed", "1800 ≥ n ≥ 1500", T.rg(1500, 1800)],
  ["oil_capacity", "4,5 lít tối thiểu", T.ge(4.5)], ["oil_capacity", "lít: 4,5", T.eq(4.5)], ["oil_capacity", "L 4,5", T.eq(4.5)], ["oil_capacity", "4,5 lít (tham khảo)", T.amb()],
  ["oil_capacity", "dung tích 4,5 lít", T.eq(4.5)], ["oil_capacity", "6 lít trở lại", T.le(6)], ["oil_capacity", "6 lít đổ lại", T.le(6)], ["oil_capacity", "không ít hơn 4,5 lít", T.ge(4.5)],
  ["compression", "1:16,5", T.amb()], ["compression", "16,5:1 tối thiểu", T.ge(16.5)], ["compression", "tỷ số nén 16,5:1", T.eq(16.5)], ["compression", "16,5 lần", T.eq(16.5)],
  ["cylinders", "xi lanh: 6", T.eq(6)], ["cylinders", "6 xi lanh tối thiểu", T.ge(6)], ["cylinders", "số xi lanh 6", T.eq(6)], ["cylinders", "6 cylinders", T.eq(6)], ["cylinders", "6 cyl", T.eq(6)],
  ["cylinders", "sáu xi lanh", T.eq(6)], ["cylinders", "6 máy", T.eq(6)],
];
for (const [code, req, tf] of REORDER) { addV("dao-thu-tu", code, req, tf); addV("dao-thu-tu-hoa", code, up(req), tf); }
// ---- 3. Đơn vị khác hệ (yêu cầu) và đơn vị mục NCC lệch ----
const UNITS = [
  ["speed", "25 v/s", T.eq(1500)], ["speed", "25 vòng/giây", T.eq(1500)], ["speed", "25 Hz", T.amb()], ["speed", "157 rad/s", T.eq(1500)], ["speed", "1500 r/min", T.eq(1500)], ["speed", "1500 min-1", T.eq(1500)],
  ["speed", "1500 min⁻¹", T.eq(1500)], ["speed", "1500 vg/ph", T.eq(1500)], ["speed", "1500 v/phút", T.eq(1500)], ["speed", "1500 RPM", T.eq(1500)], ["speed", "1500 r.p.m", T.eq(1500)], ["speed", "1,5 nghìn v/p", T.eq(1500)],
  ["oil_capacity", "4,5 dm³", T.eq(4.5)], ["oil_capacity", "4500 cm³", T.eq(4.5)], ["oil_capacity", "4500 cc", T.eq(4.5)], ["oil_capacity", "4500 ml", T.eq(4.5)], ["oil_capacity", "1,19 gal", T.amb()],
  ["oil_capacity", "4,75 qt", T.amb()], ["oil_capacity", "4,5 kg", T.amb()], ["oil_capacity", "4,5 ℓ", T.eq(4.5)], ["oil_capacity", "4,5 lít/giờ", T.amb()], ["oil_capacity", "4,5 l/h", T.amb()], ["oil_capacity", "0,0045 m³", T.eq(4.5)],
  ["oil_capacity", "4,5 lb", T.amb()], ["oil_capacity", "4,5 lit.", T.eq(4.5)], ["oil_capacity", "4,5 LIT", T.eq(4.5)],
  ["displacement", "12700 cc", T.eq(12.7)], ["displacement", "12,7 dm3", T.eq(12.7)], ["displacement", "775 in³", T.amb()], ["displacement", "775 cu.in", T.amb()],
  ["compression", "16,5", T.eq(16.5)], ["compression", "16,5:1,0", T.amb()], ["compression", "16,5/1", T.eq(16.5)],
  ["bore_stroke", "10,2 x 12 cm", "amb"], ["bore_stroke", "102 x 120 mm", "eq"], ["bore_stroke", "102mm x 120mm", "eq"], ["bore_stroke", "102 × 120 mm", "eq"], ["bore_stroke", "102 X 120 MM", "eq"],
  ["bore_stroke", "102 * 120 mm", "eq"], ["bore_stroke", "102 х 120 mm", "eq"], ["bore_stroke", "4,02\" x 4,72\"", "amb"], ["bore_stroke", "102 x 120 cm", "amb"], ["bore_stroke", "102,0 x 120,0 mm", "eq"],
  ["bore_stroke", "102 x 120 x 6 mm", "amb"], ["bore_stroke", "≥ 102 x 120 mm", "amb"], ["bore_stroke", "120 x 102 mm", "rev"], ["bore_stroke", "1.020 x 1.200 mm", "amb"],
];
for (const [code, req, tf] of UNITS) {
  if (code === "bore_stroke") {
    for (const v of ["102 x 120", "105 x 130", "102x120", "102 × 120"]) {
      const same = /^102\s*[x×]\s*120$/.test(v);
      add("don-vi", code, req, [{ value: v, unit: "mm" }], tf === "eq" ? yn(same) : tf === "rev" ? "no" : "amb");
      add("don-vi-muc-lech", code, req, [{ value: v, unit: "in" }], "amb");
      add("don-vi-muc-lech", code, req, [{ value: v }], "amb");
    }
    continue;
  }
  addV("don-vi", code, req, tf);
}
// đơn vị của MỤC NCC khác lệch / thiếu (yêu cầu dạng trắng): không được khớp / KHÁC chắc chắn
for (const [code, req, vals, units] of [
  ["oil_capacity", "4,5 lít", [4.5, 4500, 6], ["cc", "ml", "mL", "qt", "gal", "kg", undefined, "l", "lít"]],
  ["displacement", "12,7 lít", [12.7, 12700], ["cc", "cm3", undefined, "in3"]],
  ["coolant_capacity", "≥ 20 lít", [20, 25, 5.3], ["gal", undefined, "kg"]],
  ["speed", "1500 v/p", [1500, 25, 50], ["Hz", "v/s", "rps", undefined, "rpm"]],
]) for (const v of vals) for (const u of units) {
  const it = { value: v }; if (u !== undefined) it.unit = u;
  const truth = (code === "speed" && (u === "rpm" || u === undefined) && v === 1500) ? "yes" : (code === "speed" && u === "rpm") ? "no" : "amb";
  add(code === "speed" && u !== "rpm" && !(u === undefined && false) ? "gia-dinh-speed-unit" : "don-vi-muc-lech", code, req, [it], truth);
  add("don-vi-muc-lech", code, req, [{ ...it, missing: ["unit"] }], "amb");
}
// ---- 4. Hai yêu cầu trong một câu ----
const TWO = [
  ["speed", "≥ 1500 v/p và ≤ 1800 v/p", T.rg(1500, 1800)], ["speed", "≥ 1500 v/p, ≤ 1800 v/p", T.rg(1500, 1800)], ["speed", "1500 v/p, 50 Hz", T.eq(1500)], ["speed", "1500 v/p / 1800 v/p", (v) => yn(v === 1500 || v === 1800)],
  ["speed", "1500 v/p (50Hz) hoặc 1800 v/p (60Hz)", (v) => yn(v === 1500 || v === 1800)], ["speed", "1500 v/p; 4 cực", T.eq(1500)], ["speed", "1500 - 1800 v/p, ưu tiên 1500", T.rg(1500, 1800)],
  ["speed", "tối thiểu 1500 tối đa 1800 v/p", T.rg(1500, 1800)], ["speed", "≥ 1500 ≤ 1800 v/p", T.rg(1500, 1800)], ["speed", "1500 v/p 1800 v/p", T.amb()], ["speed", "1500 v/p - 50 Hz", T.eq(1500)],
  ["speed", "1500 v/p - 4 cực", T.eq(1500)], ["speed", "1500 - 4 cực", T.eq(1500)], ["speed", "1500 - 50", T.amb()], ["speed", "1500 v/p - 1800", T.rg(1500, 1800)], ["speed", "1500 - 1800 - 3000 v/p", T.amb()],
  ["oil_capacity", "≥ 4,5 lít; ≤ 6 lít", T.rg(4.5, 6)], ["oil_capacity", "4,5 lít dầu, 20 lít nước", T.eq(4.5)], ["oil_capacity", "4,5 lít (cacte) + 0,5 lít (lọc)", T.amb()], ["oil_capacity", "4,5 - 0,5 lít", T.amb()],
  ["oil_capacity", "tối thiểu 4 lít tối đa 6 lít", T.rg(4, 6)], ["oil_capacity", "4 lít - 6 lít - 8 lít", T.amb()],
  ["compression", "16,5:1 ± 0,5", T.amb()], ["compression", "16:1 hoặc 17:1", (v) => yn(v === 16 || v === 17)], ["compression", "≥ 16:1 và ≤ 17:1", T.rg(16, 17)], ["compression", "16:1, 4 kỳ", T.eq(16)],
  ["cylinders", "tối thiểu 4 xi lanh, tối đa 8 xi lanh", T.rg(4, 8)], ["cylinders", "6 xi lanh 4 kỳ", T.eq(6)], ["cylinders", "6 xi lanh, 102 x 120 mm", T.eq(6)], ["cylinders", "6 xi lanh, V8", T.amb()],
  ["cylinders", "6 xi lanh thẳng hàng 4 kỳ", T.eq(6)], ["cylinders", "6 - 8", T.rg(6, 8)], ["cylinders", "6 xi lanh - 4 kỳ", T.eq(6)], ["cylinders", "6 - 4 kỳ", T.amb()], ["cylinders", "V6 - V8", T.rg(6, 8)],
  ["displacement", "12,7 lít / 775 in3", T.eq(12.7)], ["displacement", "12,7 lít - 13 lít", T.rg(12.7, 13)],
];
for (const [code, req, tf] of TWO) { addV("hai-yeu-cau", code, req, tf); addV("hai-yeu-cau-hoa", code, title(req), tf); }
// ---- 5. Số âm / 0 / dấu trừ lạ ----
const NEG = [
  ["speed", "0 v/p", T.eq(0)], ["speed", "≥ 0 v/p", T.ge(0)], ["speed", "-1500 v/p", T.amb()], ["speed", "− 1500 v/p", T.amb()], ["speed", "≥ -1500 v/p", T.amb()], ["speed", "từ 0 đến 1800 v/p", T.rg(0, 1800)],
  ["speed", "0 - 1800 v/p", T.rg(0, 1800)], ["speed", "-1500 - 1800 v/p", T.amb()], ["speed", "1500 - -1800 v/p", T.amb()], ["speed", "≤ 0 v/p", T.le(0)], ["speed", "0", T.eq(0)], ["speed", "00 v/p", T.eq(0)],
  ["speed", "01500 v/p", T.eq(1500)], ["speed", "1500,0 v/p", T.eq(1500)], ["speed", "1.500,0 v/p", T.eq(1500)], ["speed", "1500.0 v/p", T.eq(1500)], ["speed", "1 500,5 v/p", T.amb()], ["speed", "1.5 v/p", T.amb()],
  ["oil_capacity", "0 lít", T.eq(0)], ["oil_capacity", "-4,5 lít", T.amb()], ["oil_capacity", "≥ 0 lít", T.ge(0)], ["oil_capacity", "0,0 lít", T.eq(0)], ["oil_capacity", "từ 0 đến 6 lít", T.rg(0, 6)],
  ["oil_capacity", "4,5,0 lít", T.amb()], ["oil_capacity", "4..5 lít", T.amb()], ["oil_capacity", "4. 5 lít", T.amb()], ["oil_capacity", ",5 lít", T.amb()], ["oil_capacity", "4, 5 lít", T.amb()], ["oil_capacity", "04,5 lít", T.eq(4.5)],
  ["compression", "0:1", T.eq(0)], ["compression", "-16:1", T.amb()], ["compression", "16 - 1", T.amb()], ["compression", "17 - 1:1", T.amb()], ["compression", "0 - 18:1", T.rg(0, 18)],
  ["cylinders", "0 xi lanh", T.eq(0)], ["cylinders", "-6 xi lanh", T.amb()], ["cylinders", "6,5 xi lanh", T.amb()], ["cylinders", "6.0 xi lanh", T.eq(6)], ["cylinders", "V0", T.eq(0)], ["cylinders", "06", T.eq(6)],
];
for (const [code, req, tf] of NEG) addV("am-0-so-la", code, req, tf, [...VALS[code], 0]);
// ---- 6. Đơn vị thiếu ----
const NOUNIT = [
  ["speed", "1500", T.eq(1500)], ["speed", "≥ 1500", T.ge(1500)], ["speed", "1500 - 1800", T.rg(1500, 1800)], ["speed", "tối đa 1800", T.le(1800)],
  ["oil_capacity", "4,5", T.eq(4.5)], ["oil_capacity", "≥ 4,5", T.ge(4.5)], ["oil_capacity", "4 - 6", T.rg(4, 6)], ["oil_capacity", "tối đa 6", T.le(6)], ["oil_capacity", "4 - 6 lít", T.rg(4, 6)], ["oil_capacity", "4 lít - 6", T.amb()],
  ["displacement", "12,7", T.eq(12.7)], ["displacement", "≥ 12", T.ge(12)], ["coolant_capacity", "20", T.eq(20)],
  ["compression", "16", T.eq(16)], ["compression", "≥ 16", T.ge(16)], ["compression", "16 - 18", T.rg(16, 18)],
  ["cylinders", "6", T.eq(6)], ["cylinders", "≥ 6", T.ge(6)], ["cylinders", "≤ 8", T.le(8)], ["cylinders", "4 - 8", T.rg(4, 8)],
];
for (const [code, req, tf] of NOUNIT) { addV("thieu-don-vi", code, req, tf); addV("thieu-don-vi", code, `${req} `, tf); }
for (const r of ["102 x 120", "102 mm x 120", "102 x 120 m", "102 x 120 mm."]) for (const v of ["102 x 120", "105 x 130"])
  add("thieu-don-vi", "bore_stroke", r, [{ value: v, unit: "mm" }], r === "102 x 120 m" ? "amb" : yn(v === "102 x 120"));
// ---- 7. Khoảng đảo / biến thể khoảng ----
const RANGES = [
  ["speed", "1800 - 1500 v/p", T.rg(1500, 1800)], ["speed", "từ 1800 đến 1500 v/p", T.rg(1500, 1800)], ["speed", "1800–1500 v/p", T.rg(1500, 1800)], ["speed", "1.800 - 1.500 v/p", T.rg(1500, 1800)],
  ["speed", "1500 v/p - 1800 v/p", T.rg(1500, 1800)], ["speed", "1500—1800 v/p", T.rg(1500, 1800)], ["speed", "1500 to 1800 rpm", T.rg(1500, 1800)], ["speed", "1500..1800 v/p", T.rg(1500, 1800)],
  ["speed", "trong khoảng 1500 - 1800 v/p", T.rg(1500, 1800)], ["speed", "từ 1500 v/p đến 1800 v/p", T.rg(1500, 1800)], ["speed", "TỪ 1500 ĐẾN 1800 V/P", T.rg(1500, 1800)], ["speed", "từ1500đến1800v/p", T.rg(1500, 1800)],
  ["speed", "1500 - 1500 v/p", T.rg(1500, 1500)], ["speed", "từ 1500 - 1800 v/p", T.rg(1500, 1800)], ["speed", "1500 ‒ 1800 v/p", T.rg(1500, 1800)], ["speed", "1500 ‑ 1800 v/p", T.rg(1500, 1800)],
  ["oil_capacity", "6 - 4 lít", T.rg(4, 6)], ["oil_capacity", "từ 6 đến 4 lít", T.rg(4, 6)], ["oil_capacity", "6–4,5 L", T.rg(4.5, 6)], ["oil_capacity", "4,5 - 4,5 lít", T.rg(4.5, 4.5)],
  ["compression", "18 - 16", T.rg(16, 18)], ["compression", "18:1 - 16:1", T.rg(16, 18)], ["compression", "từ 17 đến 16,5", T.rg(16.5, 17)],
  ["cylinders", "8 - 4 xi lanh", T.rg(4, 8)], ["cylinders", "từ 8 đến 6 xi lanh", T.rg(6, 8)], ["cylinders", "12 - 6", T.rg(6, 12)],
  ["displacement", "15 - 12 lít", T.rg(12, 15)], ["coolant_capacity", "25 - 18 lít", T.rg(18, 25)],
];
for (const [code, req, tf] of RANGES) addV("khoang", code, req, tf);
// ---- 8. Dấu so sánh lạ / ghép ----
const OPS = [["=", "eq"], ["= ", "eq"], ["≥= ", "amb"], ["≥≥ ", "amb"], ["> = ", "ge"], [">=< ", "amb"], ["≠ ", "ne"], ["!= ", "ne"], ["<> ", "ne"], ["≯ ", "le"], ["≮ ", "ge"], ["≱ ", "lt"], ["≰ ", "gt"],
  ["=> ", "ge"], ["=< ", "le"], ["≥ ≤ ", "amb"], ["＞＝", "ge"], ["≥:", "ge"], ["≥ :", "ge"], ["tối thiểu tối đa ", "amb"], ["tối đa: ", "le"], ["tối thiểu:: ", "ge"], ["không nhỏ hơn hoặc bằng ", "gt"], ["không lớn hơn hoặc bằng ", "lt"],
  ["không phải ", "ne"], ["không ", "amb"], ["không bằng ", "ne"], ["khác ", "ne"], ["không tối thiểu ", "amb"], ["không thể nhỏ hơn ", "ge"], ["không được vượt quá ", "le"], ["không được nhỏ hơn ", "ge"]];
const opT = (op, n) => ({ eq: T.eq(n), ge: T.ge(n), le: T.le(n), gt: T.gt(n), lt: T.lt(n), ne: (v) => yn(v !== n), amb: T.amb() }[op]);
for (const [p, op] of OPS) {
  addV("dau-la", "speed", `${p}1500 v/p`, opT(op, 1500)); addV("dau-la", "oil_capacity", `${p}4,5 lít`, opT(op, 4.5));
  addV("dau-la", "compression", `${p}16,5:1`, opT(op, 16.5)); addV("dau-la", "cylinders", `${p}6 xi lanh`, opT(op, 6));
}
// ---- 9. Xi lanh: kiểu xếp, ký hiệu ----
const CYL = [["V12", 12, "eq"], ["12V", 12, "eq"], ["12 V", 12, "eq"], ["V 8", 8, "eq"], ["v8", 8, "eq"], ["W12", 12, "amb"], ["8 xi lanh xếp chữ V", 8, "eq"], ["8 xi lanh hình chữ V", 8, "eq"],
  ["L6", 6, "amb"], ["I6", 6, "amb"], ["6L", 6, "amb"], ["6 xi lanh đối đỉnh", 6, "amb"], ["6 xilanh", 6, "eq"], ["6 xy lanh", 6, "eq"], ["6 XI LANH THẲNG HÀNG", 6, "eq"], ["6 xi-lanh", 6, "eq"],
  ["6 xi lanh, thẳng hàng, 4 kỳ", 6, "eq"], ["V8 hoặc V12", 8, "or"], ["≥ V8", 8, "ge"], ["V8 trở lên", 8, "ge"], ["tối thiểu V8", 8, "ge"], ["V8 - V12", 8, "rg"], ["V6 thẳng hàng", 6, "amb"],
  ["2x6 xi lanh", 12, "amb"], ["6x2 xi lanh", 12, "amb"], ["6 + 6 xi lanh", 12, "amb"], ["16V", 16, "eq"], ["V-16", 16, "eq"], ["V – 8", 8, "amb"], ["8 v", 8, "eq"], ["V08", 8, "eq"]];
for (const [r, n, op] of CYL) addV("xi-lanh-kieu", "cylinders", r, op === "eq" ? T.eq(n) : op === "ge" ? T.ge(n) : op === "or" ? (v) => yn(v === 8 || v === 12) : op === "rg" ? T.rg(8, 12) : T.amb(), [4, 6, 8, 12, 16]);
// ---- 10. Biên làm tròn (roundCompat) với ≥ / ≤ / khoảng ----
for (const [code, req, n, op] of [["oil_capacity", "≤ 4,5 lít", 4.5, "le"], ["oil_capacity", "≥ 4,5 lít", 4.5, "ge"], ["oil_capacity", "4,5 lít", 4.5, "eq"], ["oil_capacity", "từ 4 đến 4,5 lít", 4.5, "le"],
  ["displacement", "≤ 12,7 lít", 12.7, "le"], ["displacement", "≥ 12,7 lít", 12.7, "ge"], ["compression", "≤ 16,5:1", 16.5, "le"], ["compression", "≥ 16,5:1", 16.5, "ge"], ["compression", "≥ 17:1", 17, "ge"], ["compression", "16,5:1", 16.5, "eq"]])
  for (const d of [-0.06, -0.04, -0.01, 0, 0.01, 0.04, 0.06, -0.4, 0.4]) {
    const v = Math.round((n + d) * 1000) / 1000;
    const strict = op === "le" ? v <= n : op === "ge" ? v >= n : v === n;
    add("bien-lam-tron", code, req, one(code, v), strict ? "yes" : "lamtron");
  }
// ---- 11. Nhiều mục NCC khác cùng lúc ----
for (const [code, req, sets] of [["speed", "≥ 1500 v/p", [[1500, 1800], [1500, 1200], [1200, 1000]]], ["oil_capacity", "4,5 lít", [[4.5, 4.5], [4.5, 6], [6, 7]]], ["cylinders", "6 xi lanh", [[6, 6], [6, 8], [8, 4]]]])
  for (const s of sets) {
    const tf = code === "speed" ? T.ge(1500) : code === "oil_capacity" ? T.eq(4.5) : T.eq(6), ts = s.map(tf);
    add("nhieu-muc", code, req, s.map((v, i) => ({ value: v, ...(UNIT[code] ? { unit: UNIT[code] } : {}), ids: [`ncc${i}`] })), ts.every((t) => t === "yes") ? "yes" : ts.every((t) => t === "no") ? "no" : "amb");
  }

const rows = [];
let err = 0, errK = 0, errD = 0, cons = 0, compared = 0, lamtronK = 0;
const by = {};
for (const k of cases) {
  const out = run(k.code, k.req, k.items);
  let truth = k.truth;
  if (truth === "lamtron") { if (out === "K") lamtronK++; truth = "no"; }
  const wrongK = out === "K" && truth !== "yes" && k.truth !== "lamtron", wrongD = out === "D" && truth !== "no";
  const wrong = wrongK || wrongD || out.startsWith("STATUS") || out === "K?";
  const careful = out === "N" && truth !== "amb";
  if (out === "K" || out === "D") compared++;
  if (wrong && !k.group.startsWith("gia-dinh")) { err++; if (wrongK) errK++; if (wrongD) errD++; }
  if (careful) cons++;
  const g = (by[k.group] ||= { n: 0, K: 0, D: 0, N: 0, wrong: 0 });
  g.n++; g[out[0]] = (g[out[0]] || 0) + 1; if (wrong) g.wrong++;
  const vs = k.items.map((it) => String(it.value) + (it.unit ? " " + it.unit : "") + (it.missing ? " (thiếu đv)" : "")).join(" | ");
  rows.push([k.group, JSON.stringify(k.req), vs, k.truth, out, wrong ? "SAI" : k.truth === "lamtron" && out === "K" ? "khớp-do-làm-tròn" : careful ? "thận trọng" : "đúng"].join("\t"));
}
console.log(`tổng ${cases.length} ca; so được (K/D) ${compared}; SAI ${err} (khớp sai ${errK}, KHÁC sai ${errD}); thận trọng ${cons}; khớp nhờ làm tròn ở biên ≥/≤ ${lamtronK}`);
for (const [g, v] of Object.entries(by)) console.log(g, JSON.stringify(v));
fs.writeFileSync(process.argv[3] || "probe4.tsv", "nhóm\tyêu cầu HSMT (JSON)\tsố NCC khác\tsự thật\tkết quả\tđánh giá\n" + rows.join("\n") + "\n");
