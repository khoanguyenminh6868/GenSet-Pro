// So top 30 hai lượt do-gop (cùng bidhist): mỗi lượt đổi → dòng vào / ra; phân loại mỗi dòng:
//   "dòng <ncc> mới"   : khoá dòng của NCC đổi dữ liệu (ncc tham số) mà gốc không có trong `all` của lượt (dòng / bản ghi mới)
//   "dòng <ncc> có ở gốc": khoá có ở `all` gốc (đổi điểm / thứ hạng)
//   "động cơ có bản ghi mới": dòng NCC khác mà mã động cơ (ô 2 của khoá) nằm trong danh sách động cơ có bản ghi mới (tham số)
//   "ranh": lượt có dòng thuộc hai loại trên vào / ra — dòng khác bị đẩy qua ranh 30
//   "chưa giải thích": còn lại
// node cmp.mjs <gốc.json> <nhánh.json> <ncc> <tệp danh sách mã động cơ (một mã / dòng, khoá bỏ dấu)> <out.tsv>
import fs from "node:fs";
const [aF, bF, ncc, engF, out] = process.argv.slice(2);
const A = JSON.parse(fs.readFileSync(aF, "utf8")), B = JSON.parse(fs.readFileSync(bF, "utf8"));
const ENG = new Set(fs.readFileSync(engF, "utf8").split("\n").map((x) => x.trim()).filter(Boolean));
const rows = [], cnt = { luot: 0, doiCho: 0, vao: 0, ra: 0 }, kinds = {};
const keys = new Set([...Object.keys(A), ...Object.keys(B)]);
let onlyOne = 0;
for (const k of [...keys].sort()) {
  const a = A[k], b = B[k];
  if (!a || !b) { onlyOne++; continue; }
  if (JSON.stringify(a.top) === JSON.stringify(b.top)) continue;
  cnt.luot++;
  const sa = new Set(a.top), sb = new Set(b.top);
  const vao = b.top.filter((x) => !sa.has(x)), ra = a.top.filter((x) => !sb.has(x));
  if (!vao.length && !ra.length) { cnt.doiCho++; rows.push([k, "=", "chỉ đổi chỗ", ""].join("\t")); continue; }
  const allA = new Set((a.all || []).map((x) => (Array.isArray(x) ? x[0] : x)));
  const cls = (x, dir) => {
    const [sup, eng] = x.split("|");
    if (sup === ncc) return dir === "+" && !allA.has(x) ? `dòng ${ncc} mới` : `dòng ${ncc} có ở gốc`;
    if (ENG.has(eng)) return "động cơ có bản ghi mới";
    return null;
  };
  const c = [...vao.map((x) => ["+", x, cls(x, "+")]), ...ra.map((x) => ["-", x, cls(x, "-")])];
  const direct = c.some((x) => x[2]);
  for (const [dir, x, k0] of c) {
    const kind = k0 || (direct ? "ranh (lượt có dòng mới / bản ghi mới vào, ra)" : "chưa giải thích");
    kinds[dir + " " + kind] = (kinds[dir + " " + kind] || 0) + 1;
    rows.push([k, dir, kind, x.slice(0, 300)].join("\t"));
    if (dir === "+") cnt.vao++; else cnt.ra++;
  }
}
fs.writeFileSync(out, rows.join("\n") + "\n");
console.log(JSON.stringify({ ...cnt, chiMotBen: onlyOne }), "\n", JSON.stringify(kinds, null, 1));
