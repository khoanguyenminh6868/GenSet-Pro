// node rmmap.mjs <wt> <id> <old:new>... — delete the old tables + sources + files of each old n (same URL as its new n), retarget
// productLines / controllers / strengths src, set each new source's quote = every row of its tables (+ kept extra quote lines).
import fs from "node:fs"; import path from "node:path";
const [, , wt, id, ...pairs] = process.argv;
const map = new Map(pairs.map((p) => p.split(":").map(Number)));
const f = path.join(wt, "suppliers", "cn", `${id}.json`);
const S = JSON.parse(fs.readFileSync(f, "utf8"));
for (const [o, n] of map) if (S.sources.find((s) => s.n === o).url !== S.sources.find((s) => s.n === n).url) throw new Error(`n${o} ↔ n${n} khác URL`);
S.specTables = S.specTables.filter((t) => !map.has(t.n));
S.sources = S.sources.filter((s) => !map.has(s.n));
for (const o of map.keys()) fs.rmSync(path.join(wt, "suppliers", "sources", id, `${o}.md`));
let moved = 0;
for (const k of ["productLines", "controllers", "strengths"]) for (const p of S[k] || []) for (const o of [p, p.power].filter(Boolean))
  if (Array.isArray(o.src) && o.src.some((n) => map.has(n))) { o.src = [...new Set(o.src.map((n) => map.get(n) ?? n))]; moved++; }
for (const n of new Set(map.values())) S.sources.find((s) => s.n === n).quote = S.specTables.filter((t) => t.n === n).flatMap((t) => t.rows);
fs.writeFileSync(f, JSON.stringify(S, null, 2) + "\n");
console.log(`xoá ${map.size} nguồn cũ, trỏ lại ${moved} src`);
