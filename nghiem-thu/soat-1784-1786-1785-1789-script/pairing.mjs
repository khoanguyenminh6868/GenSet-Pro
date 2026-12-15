import fs from "node:fs";
const [, , A, B, NCC] = process.argv;
const ja = JSON.parse(fs.readFileSync(A, "utf8")), jb = JSON.parse(fs.readFileSync(B, "utf8"));
const sup = (s) => s.split("|")[0], eng = (s) => s.split("|")[1];
const T = { lenDiff: 0, lenDiffEx: [], pairs: 0, pairsSameScore: 0, unmatchedRa: [], unmatchedVao: [], otherRa: [], otherVao: [] };
const scoreOf = (j, id, x) => (j[id].all.find((r) => r[0] === x) || [])[1];
for (const id of Object.keys(ja)) {
  const a = ja[id], b = jb[id];
  if (JSON.stringify(a.top) === JSON.stringify(b.top)) continue;
  if (a.top.length !== b.top.length) { T.lenDiff++; if (T.lenDiffEx.length < 3) T.lenDiffEx.push(`${id}: ${a.top.length}→${b.top.length}`); }
  const A_ = new Set(a.top), B_ = new Set(b.top);
  const ra = a.top.filter((x) => !B_.has(x)), vao = b.top.filter((x) => !A_.has(x));
  const used = new Set();
  for (const x of ra.filter((x) => sup(x) === NCC)) {
    const m = vao.find((y, i) => !used.has(i) && sup(y) === NCC && eng(y) === eng(x));
    if (m) { used.add(vao.indexOf(m)); T.pairs++; if (scoreOf(ja, id, x) === scoreOf(jb, id, m)) T.pairsSameScore++; }
    else T.unmatchedRa.push(`${id}\t${x.slice(0, 110)}`);
  }
  vao.forEach((y, i) => { if (sup(y) === NCC && !used.has(i)) T.unmatchedVao.push(`${id}\t${y.slice(0, 110)}`); });
  for (const x of ra) if (sup(x) !== NCC) T.otherRa.push(`${id}\t${x.slice(0, 110)}`);
  for (const y of vao) if (sup(y) !== NCC) T.otherVao.push(`${id}\t${y.slice(0, 110)}`);
}
console.log(JSON.stringify({ lenDiff: T.lenDiff, lenDiffEx: T.lenDiffEx, pairs: T.pairs, pairsSameScore: T.pairsSameScore, unmatchedRa: T.unmatchedRa.length, unmatchedVao: T.unmatchedVao.length, otherRa: T.otherRa.length, otherVao: T.otherVao.length }));
fs.writeFileSync(process.argv[5], ["## unmatchedRa", ...T.unmatchedRa, "## unmatchedVao", ...T.unmatchedVao, "## otherRa", ...T.otherRa, "## otherVao", ...T.otherVao].join("\n") + "\n");
