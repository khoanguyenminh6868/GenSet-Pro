import fs from "node:fs";
const SC = "/tmp/claude-0/s/571872746876/scratchpad";
const A = JSON.parse(fs.readFileSync(`${SC}/top/base.json`, "utf8")), B = JSON.parse(fs.readFileSync(`${SC}/top/pr.json`, "utf8"));
const eng = (r) => r.split("|")[1];
const stat = {};
const add = (k, id) => { (stat[k] = stat[k] || new Set()).add(id); };
const cnt = {};
for (const id of Object.keys(A)) {
  const a = A[id], b = B[id], sa = new Set(a.top), sb = new Set(b.top);
  for (const r of a.top) if (!sb.has(r)) { const k = "ra:" + eng(r); cnt[k] = (cnt[k] || 0) + 1; add(k, id); }
  for (const r of b.top) if (!sa.has(r)) { const k = "vào:" + eng(r); cnt[k] = (cnt[k] || 0) + 1; add(k, id); }
}
const top = Object.entries(cnt).sort((x, y) => y[1] - x[1]).slice(0, 25);
console.log(top.map(([k, n]) => `${n}\t${k}\t${stat[k].size} lượt`).join("\n"));
for (const k of ["ra:JE493DB03", "vào:YC6MK350LD20"]) console.log(k, cnt[k], [...(stat[k] || [])].join(","));
