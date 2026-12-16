// node gmrm.mjs <wt> <oldcov.json> <newN> — delete the old Tìm NCC tables (+ sources + files) whose every record is covered by the
// new catalog read (or that give no record), retarget productLines / controllers src to the new n of the same URL, quote = all rows.
import fs from "node:fs"; import path from "node:path";
const [, , wt, covFile, newN] = process.argv;
const cov = JSON.parse(fs.readFileSync(covFile, "utf8"));
const f = path.join(wt, "suppliers", "cn", "genmac.json");
const S = JSON.parse(fs.readFileSync(f, "utf8"));
const drop = new Set([...cov.covered, ...cov.norec]);
const N = +newN, url = S.sources.find((s) => s.n === N).url;
for (const n of drop) if (S.sources.find((s) => s.n === n).url !== url) throw new Error(`n${n} khác URL`);
S.specTables = S.specTables.filter((t) => !drop.has(t.n));
S.sources = S.sources.filter((s) => !drop.has(s.n));
for (const n of drop) fs.rmSync(path.join(wt, "suppliers", "sources", "genmac", `${n}.md`));
let moved = 0;
for (const k of ["productLines", "controllers", "strengths"]) for (const p of S[k] || []) {
  for (const o of [p, p.power].filter(Boolean)) if (Array.isArray(o.src) && o.src.some((n) => drop.has(n))) { o.src = [...new Set(o.src.map((n) => (drop.has(n) ? N : n)))]; moved++; }
}
const src = S.sources.find((s) => s.n === N);
src.quote = S.specTables.filter((t) => t.n === N).flatMap((t) => t.rows);
fs.writeFileSync(f, JSON.stringify(S, null, 2) + "\n");
console.log(`xoá ${drop.size} bảng/nguồn, trỏ lại ${moved} src → n${N}, câu trích ${src.quote.length} dòng`);
