// usage: node cmp.mjs a.jsonl b.jsonl [outprefix] — so theo NỘI DUNG (bỏ n/table/row), multiset
import fs from "node:fs";
const [a, b, pre] = process.argv.slice(2);
const load = (f) => fs.readFileSync(f, "utf8").trim().split("\n").map((l) => JSON.parse(l));
const norm = (r) => { const { n, table, row, ...x } = r; return JSON.stringify(x); };
const cnt = (arr) => { const m = new Map(); for (const r of arr) { const k = norm(r); (m.get(k) || m.set(k, []).get(k)).push(r); } return m; };
const A = cnt(load(a)), B = cnt(load(b));
const lost = [], gained = [];
for (const [k, v] of A) { const d = v.length - (B.get(k)?.length || 0); for (let i = 0; i < d; i++) lost.push(v[i]); }
for (const [k, v] of B) { const d = v.length - (A.get(k)?.length || 0); for (let i = 0; i < d; i++) gained.push(v[i]); }
const by = (xs) => { const m = {}; for (const r of xs) m[r.ncc] = (m[r.ncc] || 0) + 1; return m; };
console.log("mất", lost.length, JSON.stringify(by(lost)), "thêm", gained.length, JSON.stringify(by(gained)));
if (pre) {
  fs.writeFileSync(pre + ".lost.jsonl", lost.map((r) => JSON.stringify(r)).join("\n"));
  fs.writeFileSync(pre + ".gained.jsonl", gained.map((r) => JSON.stringify(r)).join("\n"));
}
