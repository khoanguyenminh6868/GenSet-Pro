// node topcmp.mjs <main.json> <pr.json> <ncc[,ncc]> <out.tsv>: so top 30 từng lượt (tự viết): dòng vào / ra, đổi chỗ, điểm, `all`, `dropped`
import fs from "node:fs";
const [, , A, B, NCCS, OUT] = process.argv;
const ja = JSON.parse(fs.readFileSync(A, "utf8")), jb = JSON.parse(fs.readFileSync(B, "utf8"));
const pr = new Set((NCCS || "").split(",").filter(Boolean));
const ids = Object.keys(ja); const tsv = [];
let nIdent = 0, nTopChg = 0, nOrderOnly = 0, nScoreChg = 0, nAllChg = 0, nDropChg = 0, vao = 0, ra = 0;
const reasonVao = {}, reasonRa = {};
const sup = (s) => s.split("|")[0], eng = (s) => s.split("|")[1];
for (const id of ids) {
  const a = ja[id], b = jb[id];
  if (!b) { tsv.push(`${id}\tTHIẾU Ở PR`); continue; }
  const sa = JSON.stringify([a.top, a.topScore]), sb = JSON.stringify([b.top, b.topScore]);
  const allSame = JSON.stringify(a.all) === JSON.stringify(b.all), dropSame = a.dropped === b.dropped;
  if (!allSame) nAllChg++; if (!dropSame) nDropChg++;
  if (sa === sb) { if (allSame && dropSame) nIdent++; continue; }
  const A_ = new Set(a.top), B_ = new Set(b.top);
  const out = a.top.filter((x) => !B_.has(x)), inn = b.top.filter((x) => !A_.has(x));
  if (!out.length && !inn.length) { nOrderOnly++; tsv.push(`${id}\tCHỈ ĐỔI CHỖ / ĐIỂM\t\t`); continue; }
  nTopChg++;
  const enginesNew = new Set(inn.map(eng));
  for (const x of out) { ra++; const why = pr.has(sup(x)) ? "dòng NCC của PR ra" : enginesNew.has(eng(x)) ? "NCC khác, cùng động cơ với dòng vào" : "NCC khác, ranh (đẩy ra)"; reasonRa[why] = (reasonRa[why] || 0) + 1; tsv.push(`${id}\tRA\t${why}\t${x.slice(0, 160)}`); }
  for (const x of inn) { vao++; const why = pr.has(sup(x)) ? "dòng NCC của PR vào" : "NCC khác, ranh (vào)"; reasonVao[why] = (reasonVao[why] || 0) + 1; tsv.push(`${id}\tVÀO\t${why}\t${x.slice(0, 160)}`); }
}
fs.writeFileSync(OUT, tsv.join("\n") + "\n");
console.log({ lượt: ids.length, giốngHệtMọiThứ: nIdent, topKhác: nTopChg, chỉĐổiChỗ: nOrderOnly, allKhác: nAllChg, droppedKhác: nDropChg, vào: vao, ra, reasonVao, reasonRa });
