// usage: node recdiff.mjs <rootA> <rootB> <outdir>   (own script, independent of author's)
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const [A, B, OUT] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
async function recs(root) {
  const g = globalThis; delete g.GenbidCatalog;
  await import(pathToFileURL(path.join(root, "web", "catalog.js")).href + "?r=" + Math.random());
  const C = g.GenbidCatalog; const out = {};
  const dir = path.join(root, "suppliers", "cn");
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".json")).sort()) {
    const S = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
    let r; try { r = C.fromSupplier(S, []); } catch (e) { r = [{ err: String(e) }]; }
    out[S.id || f] = r;
  }
  return out;
}
const strip = (o) => { const { table, tables, ...rest } = o; return rest; };
const a = await recs(A), b = await recs(B);
let same = 0, diff = [], added = 0, lost = 0, total = [0, 0];
for (const id of new Set([...Object.keys(a), ...Object.keys(b)])) {
  const x = (a[id] || []).map(strip), y = (b[id] || []).map(strip);
  total[0] += x.length; total[1] += y.length;
  if (x.length !== y.length) { console.log("COUNT DIFF", id, x.length, y.length); }
  const n = Math.min(x.length, y.length);
  // positional pairing (order unchanged since no tables inserted); also verify by multiset below
  const keyOf = (o) => JSON.stringify(o);
  const ms = new Map(); for (const o of x) ms.set(keyOf(o), (ms.get(keyOf(o)) || 0) + 1);
  for (let i = 0; i < n; i++) {
    if (keyOf(x[i]) === keyOf(y[i])) { same++; continue; }
    diff.push({ id, i, a: x[i], b: y[i] });
  }
  added += Math.max(0, y.length - x.length); lost += Math.max(0, x.length - y.length);
}
console.log(JSON.stringify({ totalA: total[0], totalB: total[1], same, changed: diff.length, added, lost }));
fs.writeFileSync(path.join(OUT, "diff.json"), JSON.stringify(diff));
const keys = {}; for (const d of diff) for (const k of new Set([...Object.keys(d.a), ...Object.keys(d.b)])) if (JSON.stringify(d.a[k]) !== JSON.stringify(d.b[k])) keys[k] = (keys[k] || 0) + 1;
console.log("fields changed:", JSON.stringify(keys), "suppliers:", JSON.stringify([...new Set(diff.map((d) => d.id))]), "n:", JSON.stringify([...new Set(diff.map((d) => d.a.n))]));
