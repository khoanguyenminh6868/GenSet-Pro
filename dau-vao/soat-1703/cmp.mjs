import fs from "node:fs";
const L = (f) => fs.readFileSync(f, "utf8").trim().split("\n").map((l) => JSON.parse(l));
const [g, n] = [L(process.argv[2]), L(process.argv[3])];
let diff = 0, fewer = 0, more = 0, metDown = 0, metUp = 0, ordBad = 0, ordBadG = 0, dupChanged = 0, reqDiff = 0, reqMetDown = 0, reqMetUp = 0, tot = 0, req = 0; const ex = { fewer: [], metDown: [], ord: [] };
for (let i = 0; i < g.length; i++) {
  const x = g[i], y = n[i]; tot++;
  if (!n[i].orderSameSet) { ordBad++; ex.ord.push(i); } if (!g[i].orderSameSet) ordBadG++;
  if (x.req) req++;
  const same = JSON.stringify(x.a.top) === JSON.stringify(y.a.top);
  if (!same) { diff++; if (x.req) reqDiff++; }
  if (y.a.top.length < x.a.top.length) { fewer++; ex.fewer.push(i); } if (y.a.top.length > x.a.top.length) more++;
  if (y.a.met < x.a.met) { metDown++; ex.metDown.push(i); if (x.req) reqMetDown++; } if (y.a.met > x.a.met) { metUp++; if (x.req) reqMetUp++; }
}
console.log({ tot, req, diff, reqDiff, fewer, more, metDown, metUp, reqMetDown, reqMetUp, ordBad_new: ordBad, ordBad_old: ordBadG, ex: { fewer: ex.fewer.slice(0, 5), metDown: ex.metDown.slice(0, 5), ord: ex.ord.slice(0, 5) } });
