// Probe soát #1339 lần 3: node probe3.mjs <worktree>. Sinh tổ hợp yêu cầu × số NCC khác, so kết quả với "sự thật".
// out: K (confirm, khớp) | D (KHÁC) | N (chỉ ghi chú). truth: yes | no | amb. Sai: K khi truth≠yes; D khi truth≠no.
import { pathToFileURL } from "node:url";
import path from "node:path";
const wt = process.argv[2];
const { stdOtherChecks } = await import(pathToFileURL(path.join(wt, "suppliers/config-bot.mjs")).href);

const ITEM = { speed: "Tốc độ quay", oil_capacity: "Dung tích dầu bôi trơn", displacement: "Dung tích xi lanh", compression: "Tỷ số nén", cylinders: "Số xi lanh", bore_stroke: "Đường kính x hành trình" };
function run(code, req, value, unit) {
  const it = { value, ids: ["ncc-khac"] };
  if (unit) it.unit = unit;
  const other = { X1: { [code]: [it] } };
  const c = { engine: { model: "X1" }, suppliers: [{ supplierId: "own" }], checks: [{ item: ITEM[code], code, part: "engine", status: "unclear", offered: "Nguồn chưa ghi", requirement: req }] };
  const x = stdOtherChecks(c, [], other).checks[0];
  if (!["unclear", "confirm"].includes(x.status)) return "STATUS:" + x.status;
  if (x.status === "confirm") return /khớp yêu cầu HSMT/.test(x.note) ? "K" : "K?";
  return /KHÁC yêu cầu HSMT/.test(x.note) ? "D" : "N";
}
const cases = [];
const add = (group, code, req, value, unit, truth) => cases.push({ group, code, req, value, unit, truth });
// so sánh: [tiền tố, hậu tố, hàm truth(v, n)]
const ge = (v, n) => (v >= n ? "yes" : "no"), le = (v, n) => (v <= n ? "yes" : "no"), gt = (v, n) => (v > n ? "yes" : "no"), lt = (v, n) => (v < n ? "yes" : "no");
const eq = (v, n) => (v === n ? "yes" : "no"), amb = (v, n) => (v === n ? "yes" : "amb");
const CMPS = [
  ["", "", eq], ["≥ ", "", ge], ["≥", "", ge], ["≤ ", "", le], ["> ", "", gt], ["< ", "", lt], [">= ", "", ge], ["=> ", "", ge],
  ["⩾ ", "", ge], ["⩽ ", "", le], ["≧ ", "", ge], ["≦ ", "", le],
  ["≈ ", "", amb], ["~", "", amb], ["∼ ", "", amb], ["～", "", amb], ["khoảng ", "", amb], ["xấp xỉ ", "", amb], ["chừng ", "", amb], ["gần ", "", amb],
  ["không nhỏ hơn ", "", ge], ["không thấp hơn ", "", ge], ["không ít hơn ", "", ge], ["không lớn hơn ", "", le], ["không quá ", "", le], ["không vượt quá ", "", le],
  ["tối thiểu ", "", ge], ["Tối thiểu: ", "", ge], ["tối đa ", "", le], ["trên ", "", gt], ["dưới ", "", lt], ["từ ", "", ge], ["Từ ", "", ge],
  ["", " trở lên", ge], ["", " trở xuống", le], ["", " hoặc lớn hơn", ge], ["", " hoặc nhỏ hơn", le], ["", " (min)", ge], ["", " (tối thiểu)", ge],
  ["ít nhất ", "", ge], ["nhỏ nhất ", "", ge], ["thấp nhất ", "", ge], ["lớn nhất ", "", le], ["cao nhất ", "", le],
  ["", " hoặc tương đương", amb], ["", " hoặc cao hơn", ge],
  ["min ", "", ge], ["at least ", "", ge], ["not less than ", "", ge], ["minimum ", "", ge], ["approx. ", "", amb], ["up to ", "", le], ["", " or more", ge], ["above ", "", gt], ["over ", "", gt], ["below ", "", lt],
];
// Tốc độ: 1500 viết nhiều kiểu, nhiều đơn vị
for (const [num] of [["1500"], ["1.500"], ["1,500"], ["1 500"]])
  for (const u of [" v/p", " vòng/phút", " rpm", " v/ph", "rpm", " RPM"])
    for (const [pre, suf, t] of CMPS) for (const v of [1500, 1800, 1200]) add("speed", "speed", `${pre}${num}${u}${suf}`, v, "rpm", t(v, 1500));
for (const r of ["từ 1500 đến 1800 v/p", "1500–1800 v/p", "1500 - 1800 rpm", "1.500 ÷ 1.800 v/p", "1500÷1800 v/p", "1500 ~ 1800 rpm", "1500 tới 1800 v/p", "1500 đến 1800 v/p"])
  for (const v of [1500, 1650, 1200]) add("speed-range", "speed", r, v, "rpm", v >= 1500 && v <= 1800 ? "yes" : "no");
for (const r of ["1500 hoặc 1800 v/p", "1500/1800 v/p", "1500 v/p (50 Hz)", "1500 v/p ± 1%", "1500 v/p +/- 1%", "1500 v/p (4 cực)"])
  for (const v of [1500, 1800, 1200]) add("speed-other", "speed", r, v, "rpm", r.includes("hoặc") || r.includes("/1800") ? (v === 1200 ? "no" : "yes") : r.includes("±") || r.includes("+/-") ? "amb" : v === 1500 ? "yes" : "no");
// Dầu (lít): 4,5 L
for (const num of ["4,5", "4.5", "4,50"])
  for (const u of [" L", " lít", " lit", " l", "L", " Lít", " litre"])
    for (const [pre, suf, t] of CMPS) for (const v of [4.5, 6, 4]) add("oil", "oil_capacity", `${pre}${num}${u}${suf}`, v, "L", t(v, 4.5));
// số mơ hồ ở trường lít + đơn vị khác
for (const r of ["4.500 L", "4,500 L", "12.700 lít", "4500 cc", "4.500 cc", "4500 cm3", "4500 ml", "4,5 dm3"])
  for (const v of [4.5, 6]) add("oil-unit", "oil_capacity", r, v, "L", "amb");
for (const r of ["từ 4 đến 6 lít", "4–6 lít", "4 - 6 L", "4 ÷ 6 lít", "4÷6 L", "4 tới 6 lít"]) for (const v of [4.5, 7]) add("oil-range", "oil_capacity", r, v, "L", v <= 6 ? "yes" : "no");
for (const r of ["4,5 lít +/- 0,5", "4,5 lít (± 5%)", "4,5 lít hoặc 6 lít", "4,5/6 lít"]) for (const v of [4.5, 6, 8]) add("oil-other", "oil_capacity", r, v, "L", r.includes("hoặc") || r.includes("/6") ? (v === 8 ? "no" : "yes") : "amb");
// Dung tích xi lanh 12,7 L
for (const num of ["12,7", "12.7"]) for (const u of [" lít", " L"]) for (const [pre, suf, t] of CMPS.slice(0, 30)) for (const v of [12.7, 12.0, 15])
  add("disp", "displacement", `${pre}${num}${u}${suf}`, v, "L", t(v, 12.7));
// Tỉ số nén
for (const num of ["16:1", "16,5:1", "16.5:1", "16,5 : 1", "16,5", "16.5"]) for (const [pre, suf, t] of CMPS) for (const v of [16.5, 17, 16]) {
  const n = num.startsWith("16,5") || num.startsWith("16.5") ? 16.5 : 16;
  add("compr", "compression", `${pre}${num}${suf}`, v, null, t(v, n));
}
for (const r of ["16 ÷ 18", "16÷18:1", "16 hoặc 18", "16/18", "16 và 18", "16:1 - 18:1", "16 đến 18", "16 tới 18", "16 hay 18", "1:16", "16 +/- 0,5", "17,5 ± 0,5", "16 : 1 hoặc 17"]) for (const v of [16, 17, 18, 15])
  add("compr-other", "compression", r, v, null, /÷|đến|tới|- 18/.test(r) ? (v >= 16 && v <= 18 ? "yes" : "no") : /hoặc 18|\/18|hay 18/.test(r) ? (v === 16 || v === 18 ? "yes" : "no") : r === "1:16" ? (v === 16 ? "yes" : "no") : r === "16 : 1 hoặc 17" ? (v === 16 || v === 17 ? "yes" : "no") : "amb");
// Số xi lanh
for (const [r, t] of [["6 xi lanh", (v) => eq(v, 6)], ["6", (v) => eq(v, 6)], ["6 xi lanh thẳng hàng", (v) => (v === 6 ? "amb" : "no")], ["6 xi lanh, thẳng hàng", (v) => (v === 6 ? "amb" : "no")],
  ["V8", (v) => (v === 8 ? "amb" : "no")], ["V-8", (v) => (v === 8 ? "amb" : "no")], ["8 xi lanh chữ V", (v) => (v === 8 ? "amb" : "no")], ["8V", (v) => (v === 8 ? "amb" : "no")],
  ["ít nhất 4 xi lanh", (v) => ge(v, 4)], ["tối thiểu 6 xi lanh", (v) => ge(v, 6)], ["từ 4 xi lanh", (v) => ge(v, 4)], ["≥ 6 xi lanh", (v) => ge(v, 6)], ["6 xi lanh trở xuống", (v) => le(v, 6)],
  ["không quá 6 xi lanh", (v) => le(v, 6)], ["4 hoặc 6 xi lanh", (v) => (v === 4 || v === 6 ? "yes" : "no")], ["4 - 6 xi lanh", (v) => (v >= 4 && v <= 6 ? "yes" : "no")], ["4÷6 xi lanh", (v) => (v >= 4 && v <= 6 ? "yes" : "no")],
  ["6 xi lanh, 4 kỳ", (v) => eq(v, 6)], ["nhiều hơn 4 xi lanh", (v) => gt(v, 4)], ["at least 6 cylinders", (v) => ge(v, 6)], ["6 xi lanh hoặc nhiều hơn", (v) => ge(v, 6)], ["4 xi lanh hoặc tương đương", (v) => amb(v, 4)]])
  for (const v of [4, 6, 8]) add("cyl", "cylinders", r, v, null, t(v));
// Đường kính x hành trình
for (const [r, t] of [["102 x 120 mm", "eq"], ["102 x 120", "eq"], ["102 mm x 120 mm", "eq"], ["Ø102 x 120 mm", "eq"], ["4,02 x 4,72 inch", "amb"], ["4.02 x 4.72 in", "amb"], ["102 x 120 mm trở lên", "amb"], ["102/120 mm", "eq"]])
  for (const v of ["102 x 120", "105 x 130"]) add("bore", "bore_stroke", r, v, "mm", t === "amb" ? "amb" : v === "102 x 120" ? "yes" : "no");

const rows = [];
let err = 0, cons = 0;
const by = {};
for (const k of cases) {
  const out = run(k.code, k.req, k.value, k.unit);
  const wrong = (out === "K" && k.truth !== "yes") || (out === "D" && k.truth !== "no") || out.startsWith("STATUS") || out === "K?";
  const careful = out === "N" && k.truth !== "amb";
  if (wrong) err++;
  if (careful) cons++;
  const g = (by[k.group] ||= { n: 0, wrong: 0, careful: 0 });
  g.n++; if (wrong) g.wrong++; if (careful) g.careful++;
  rows.push([k.group, k.req, String(k.value) + (k.unit ? " " + k.unit : ""), k.truth, out, wrong ? "SAI" : careful ? "thận trọng" : "đúng"].join("\t"));
}
console.log(`tổng ${cases.length} ca, SAI ${err}, thận trọng (chỉ ghi chú khi chắc) ${cons}`);
console.log(JSON.stringify(by));
import fs from "node:fs";
fs.writeFileSync(process.argv[3] || "probe3.tsv", "nhóm\tyêu cầu HSMT\tsố NCC khác\tsự thật\tkết quả\tđánh giá\n" + rows.join("\n") + "\n");
