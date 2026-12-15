import fs from "node:fs";
const [, , A, B, NCC] = process.argv;
const ja = JSON.parse(fs.readFileSync(A, "utf8")), jb = JSON.parse(fs.readFileSync(B, "utf8"));
const sup = (s) => s.split("|")[0], eng = (s) => s.split("|")[1];
const sc = (j, id, x) => (j[id].all.find((r) => r[0] === x) || [])[1];
const dist = {}; let n = 0; const ex = [];
for (const id of Object.keys(ja)) {
  const a = ja[id], b = jb[id]; if (JSON.stringify(a.top) === JSON.stringify(b.top)) continue;
  const A_ = new Set(a.top), B_ = new Set(b.top);
  const ra = a.top.filter((x) => !B_.has(x)), vao = b.top.filter((x) => !A_.has(x)); const used = new Set();
  for (const x of ra.filter((x) => sup(x) === NCC)) { const m = vao.find((y, i) => !used.has(i) && sup(y) === NCC && eng(y) === eng(x)); if (!m) continue; used.add(vao.indexOf(m));
    const d = sc(jb, id, m) - sc(ja, id, x); dist[d] = (dist[d] || 0) + 1; if (d !== 0 && ex.length < 4) ex.push(`${id} ${eng(x)} ${sc(ja, id, x)}→${sc(jb, id, m)} | ${x.slice(0, 80)} => ${m.slice(0, 80)}`); }
}
console.log(JSON.stringify(dist)); console.log(ex.join("\n"));
// 7 unmatched ra: điểm của dòng genmac cùng động cơ trong `all` của PR vs ngưỡng top
for (const id of Object.keys(ja)) { const a = ja[id], b = jb[id]; if (JSON.stringify(a.top) === JSON.stringify(b.top)) continue; const B_ = new Set(b.top);
  for (const x of a.top.filter((x) => !B_.has(x) && sup(x) === NCC)) { const same = b.all.filter((r) => sup(r[0]) === NCC && eng(r[0]) === eng(x)); const hasMatch = b.top.some((y) => sup(y) === NCC && eng(y) === eng(x)); if (!hasMatch) console.log(`UNM ${id} ${eng(x)} cũ=${sc(ja, id, x)} | mới tốt nhất cùng động cơ=${same.length ? Math.max(...same.map((r) => r[1])) : "không còn"} | ngưỡng top30 mới=${b.topScore[b.topScore.length - 1]} (n=${b.top.length})`); } }
