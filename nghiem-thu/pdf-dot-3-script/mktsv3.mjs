// node mktsv3.mjs <log1.json> <logLast.json> <diffpairs.tsv> <cmp40.tsv> <conf-new.txt> <out.tsv>
// Một bảng cho báo cáo lees-ban-trung: loai | to_may | dong_co | o | cu_hoac_ban1 | moi_hoac_ban2 | chi_tiet
import fs from "node:fs";
const [, , log1f, logf, dpf, cmpf, conff, out] = process.argv;
const l1 = JSON.parse(fs.readFileSync(log1f, "utf8")), l = JSON.parse(fs.readFileSync(logf, "utf8"));
const tsv = (f) => fs.readFileSync(f, "utf8").split("\n").filter(Boolean).map((x) => x.split("\t"));
const rows = [["loai", "to_may", "dong_co", "o", "gia_tri_1", "gia_tri_2", "chi_tiet"]];
for (const x of l1.sameRead) { const [u, g, e, why] = x.split("\t"); rows.push(["ban-trung-nap", g, e, "", "", "", `bỏ ${u}; ${why}`]); }
for (const r of tsv(dpf).slice(1)) { const vs = r[4].split(" ↔ "); rows.push(["ban-khac-khong-nap", r[0], r[1], r[3], vs[0], vs.slice(1).join(" ↔ "), r[5]]); }
for (const x of l.replacedOld) { const [on, ou, nu, g, e, f] = x.split("\t"); rows.push(["bang-cu-thay", g, e, `n${on}`, ou, nu, `${f} Hz`]); }
for (const x of l.keepOld || []) { const [u, g, e, why] = x.split("\t"); rows.push(["bang-cu-giu", g, e, "", u, "", why]); }
for (const r of tsv(cmpf).slice(1)) rows.push([`o-cu-${r[6]}`, r[2], r[3], r[5], r[7], r[8], `n${r[0]}→n${r[1]}; cũ: ${r[9]}; mới: ${r[10]}`]);
for (const r of tsv(conff)) rows.push([`o-moi-${r[0] === "trai" ? "drop" : r[0]}`, r[3], r[4], r[1], r[5], r[6], `n${r[2]}`]);
fs.writeFileSync(out, rows.map((r) => r.join("\t")).join("\n") + "\n");
const c = {}; for (const r of rows.slice(1)) c[r[0]] = (c[r[0]] || 0) + 1;
console.log(c);
