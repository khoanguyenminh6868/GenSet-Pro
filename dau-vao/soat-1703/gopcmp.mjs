// node gopcmp.mjs <goc.json> <nhanh.json> [tsv] -> số liệu so gốc ↔ nhánh (tự viết cho phiên soát #1703)
import fs from "node:fs";
const [G, N, TSV, OUTD] = process.argv.slice(2);
const g = JSON.parse(fs.readFileSync(G, "utf8")), n = JSON.parse(fs.readFileSync(N, "utf8"));
const ids = Object.keys(g); const bad = ids.filter((k) => !(k in n));
const err = ids.filter((k) => g[k].error || n[k]?.error);
const sup = (k) => k.split("|")[0], eng = (k) => k.split("|")[1];
const dupOf = (top) => top.length - new Set(top.map((k) => sup(k) + "|" + eng(k))).size;
const cnt = (top, f) => { const m = new Map(); for (const k of top) m.set(f(k), (m.get(f(k)) || 0) + 1); return m; };
const over = (top, f, lim) => [...cnt(top, f).values()].filter((v) => v > lim).length;
const ms = (a) => a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0;
const S = { rounds: 0, err: err.length, missing: bad.length, changed: 0, orderOnly: 0, rank15diff: 0, fewer: 0, more: 0, outRows: 0, inRows: 0, dupG: 0, dupN: 0, dupRoundsG: 0, dupRoundsN: 0, ncc4G: 0, ncc4N: 0, eng3G: 0, eng3N: 0, nccG: [], nccN: [], modG: [], modN: [], scG: [], scN: [], inSc: [], outSc: [] };
const changedIds = [], rowsOut = [], rowsIn = [];
for (const k of ids) {
  if (g[k].error || n[k]?.error || !n[k]) continue; S.rounds++;
  const a = g[k].top, b = n[k].top, sa = g[k].topScore, sb = n[k].topScore;
  S.dupG += dupOf(a); S.dupN += dupOf(b); if (dupOf(a)) S.dupRoundsG++; if (dupOf(b)) S.dupRoundsN++;
  S.ncc4G += over(a, sup, 4); S.ncc4N += over(b, sup, 4); S.eng3G += over(a, (x) => sup(x) + "|" + eng(x), 3) * 0 + over(a, eng, 3); S.eng3N += over(b, eng, 3);
  S.nccG.push(new Set(a.map(sup)).size); S.nccN.push(new Set(b.map(sup)).size); S.modG.push(new Set(a.map(eng)).size); S.modN.push(new Set(b.map(eng)).size);
  S.scG.push(ms(sa)); S.scN.push(ms(sb));
  const ca = cnt(a, (x) => x), cb = cnt(b, (x) => x);
  const out = [], inn = [];
  for (const [x, v] of ca) for (let i = 0; i < v - (cb.get(x) || 0); i++) out.push(x);
  for (const [x, v] of cb) for (let i = 0; i < v - (ca.get(x) || 0); i++) inn.push(x);
  if (out.length || inn.length) {
    S.changed++; changedIds.push(k); S.outRows += out.length; S.inRows += inn.length;
    if (JSON.stringify(a.slice(0, 5)) !== JSON.stringify(b.slice(0, 5))) S.rank15diff++;
    if (b.length < a.length) S.fewer++; if (b.length > a.length) S.more++;
    for (const x of out) { const i = a.indexOf(x); rowsOut.push([k, x, sa[i]]); S.outSc.push(sa[i]); }
    for (const x of inn) { const i = b.indexOf(x); rowsIn.push([k, x, sb[i]]); S.inSc.push(sb[i]); }
  } else if (JSON.stringify(a) !== JSON.stringify(b)) S.orderOnly++;
}
const R = { ...S }; for (const f of ["nccG", "nccN", "modG", "modN", "scG", "scN", "inSc", "outSc"]) R[f] = +ms(S[f]).toFixed(3);
console.log(JSON.stringify(R, null, 1));
if (OUTD) fs.writeFileSync(OUTD, JSON.stringify({ changedIds, rowsOut, rowsIn }));
if (TSV && TSV !== "-") {
  const L = fs.readFileSync(TSV, "utf8").trim().split("\n").slice(1).map((l) => l.split("\t"));
  const tOut = new Map(), tIn = new Map(); for (const c of L) { const m = c[1] === "ra" ? tOut : tIn; (m.get(c[0]) || m.set(c[0], []).get(c[0])).push(c[8]); }
  const mine = new Map(); for (const [k, x] of rowsOut) (mine.get(k) || mine.set(k, { o: [], i: [] }).get(k)).o.push(x); for (const [k, x] of rowsIn) (mine.get(k) || mine.set(k, { o: [], i: [] }).get(k)).i.push(x);
  const tk = new Set([...tOut.keys(), ...tIn.keys()]); let same = 0, diff = [], onlyMine = [], onlyT = [];
  for (const k of new Set([...mine.keys(), ...tk])) {
    const m = mine.get(k), a = m?.o.slice().sort().join("\n") ?? "", b = m?.i.slice().sort().join("\n") ?? "", ta = (tOut.get(k) || []).slice().sort().join("\n"), tb = (tIn.get(k) || []).slice().sort().join("\n");
    if (!m) onlyT.push(k); else if (!tk.has(k)) onlyMine.push(k); else if (a === ta && b === tb) same++; else diff.push(k);
  }
  console.log(JSON.stringify({ tsvRounds: tk.size, mineRounds: mine.size, giongTsv: same, khacTsv: diff.length, chiCoTrongTsv: onlyT.length, chiCoOMinh: onlyMine.length, vd_khac: diff.slice(0, 8), vd_chiTsv: onlyT.slice(0, 8), vd_chiMinh: onlyMine.slice(0, 8) }, null, 1));
}
