// So top 30 hai lượt do-gop (cùng bidhist), như catalogue-tiep-2-script/cmp.mjs nhưng NHIỀU NCC: mỗi lượt đổi → dòng vào / ra, phân loại:
//   "dòng <ncc> mới" (khoá không có ở `all` gốc) / "dòng <ncc> có ở gốc" cho NCC của PR; "động cơ có bản ghi mới / đổi" (mã động cơ ô 2
//   của khoá ∈ danh sách); "ranh" (lượt có dòng thuộc hai loại trên vào / ra); "chưa giải thích".
// Thêm: ứng viên (`all`) vào / ra / đổi điểm theo NCC.
// node cmp2.mjs <gốc.json> <nhánh.json> <ncc,ncc> <mã động cơ.txt> <out.tsv>
import fs from "node:fs";
const [aF, bF, nccs, engF, out] = process.argv.slice(2);
const A = JSON.parse(fs.readFileSync(aF, "utf8")), B = JSON.parse(fs.readFileSync(bF, "utf8"));
const N = new Set(nccs.split(","));
const ENG = new Set(fs.readFileSync(engF, "utf8").split("\n").map((x) => x.trim()).filter(Boolean));
const rows = [], cnt = { luot: 0, doiCho: 0, vao: 0, ra: 0 }, kinds = {}, cand = { vao: {}, ra: {}, diem: {} };
const keyOf = (x) => (Array.isArray(x) ? x[0] : x), scoreOf = (x) => (Array.isArray(x) ? JSON.stringify(x.slice(1)) : "");
let onlyOne = 0;
for (const k of [...new Set([...Object.keys(A), ...Object.keys(B)])].sort()) {
  const a = A[k], b = B[k];
  if (!a || !b) { onlyOne++; continue; }
  const ma = new Map((a.all || []).map((x) => [keyOf(x), scoreOf(x)])), mb = new Map((b.all || []).map((x) => [keyOf(x), scoreOf(x)]));
  for (const [x, s] of mb) { const sup = x.split("|")[0]; if (!ma.has(x)) cand.vao[sup] = (cand.vao[sup] || 0) + 1; else if (ma.get(x) !== s) cand.diem[sup] = (cand.diem[sup] || 0) + 1; }
  for (const x of ma.keys()) if (!mb.has(x)) { const sup = x.split("|")[0]; cand.ra[sup] = (cand.ra[sup] || 0) + 1; }
  if (JSON.stringify(a.top) === JSON.stringify(b.top)) continue;
  cnt.luot++;
  const sa = new Set(a.top), sb = new Set(b.top);
  const vao = b.top.filter((x) => !sa.has(x)), ra = a.top.filter((x) => !sb.has(x));
  if (!vao.length && !ra.length) { cnt.doiCho++; rows.push([k, "=", "chỉ đổi chỗ", ""].join("\t")); continue; }
  const cls = (x, dir) => {
    const [sup, eng] = x.split("|");
    if (N.has(sup)) return dir === "+" && !ma.has(x) ? `dòng ${sup} mới` : `dòng ${sup} có ở gốc`;
    if (ENG.has(eng)) return "động cơ có bản ghi mới / đổi";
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
console.log(JSON.stringify({ ...cnt, chiMotBen: onlyOne }), "\n", JSON.stringify(kinds, null, 1), "\nứng viên:", JSON.stringify(cand));
