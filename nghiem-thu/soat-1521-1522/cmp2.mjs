import fs from "node:fs";
const S = process.argv[2];
const A = JSON.parse(fs.readFileSync(S + "/r-base.json")), B = JSON.parse(fs.readFileSync(S + "/r-pr.json"));
console.log("base", A.length, "PR", B.length, "diff", B.length - A.length);
const pa = JSON.parse(fs.readFileSync(S + "/r-base.json.parts")), pb = JSON.parse(fs.readFileSync(S + "/r-pr.json.parts"));
for (const k of Object.keys(pa)) console.log("part", k, "identical:", JSON.stringify(pa[k]) === JSON.stringify(pb[k]), pa[k].length, pb[k].length);
// map use-id -> PR row id
const prOfUse = new Map(); for (const r of B) for (const u of r.uses) prOfUse.set(u, r);
const baseOfUse = new Map(); for (const r of A) for (const u of r.uses) baseOfUse.set(u, r);
console.log("use ids base", baseOfUse.size, "pr", prOfUse.size, "same set:", [...baseOfUse.keys()].every((u) => prOfUse.has(u)) && baseOfUse.size === prOfUse.size);
const bById = new Map(B.map((r) => [r.id, r]));
const splits = [], same = [], renamed = [], diffBody = [];
for (const r of A) {
  const imgs = new Map(); for (const u of r.uses) { const p = prOfUse.get(u); imgs.set(p.id, p); }
  if (imgs.size > 1) { splits.push({ base: r, to: [...imgs.values()] }); continue; }
  const p = [...imgs.values()][0];
  if (p.id !== r.id) renamed.push([r, p]); else if (p.body !== r.body || JSON.stringify(p.uses) !== JSON.stringify(r.uses) || p.model !== r.model) diffBody.push([r, p]); else same.push(r.id);
}
// renamed: also check content same
const renDiff = renamed.filter(([r, p]) => p.body !== r.body || JSON.stringify(p.uses) !== JSON.stringify(r.uses) || p.model !== r.model);
console.log("identical id+content:", same.length, " renamed-key only:", renamed.length, "(content differs:", renDiff.length + ")", " split:", splits.length, " same id but body differs:", diffBody.length);
const extra = splits.reduce((a, s) => a + s.to.length - 1, 0);
console.log("split groups", splits.length, "extra rows from splits", extra, "suppliers", new Set(splits.map((s) => s.base.sid)).size);
// each split: all parts' use sets partition base uses; body of parts vs base: aggregate check
let bad = 0; const tsv = ["sid\tbase_key\tparts\tnames\tn_use\tpower_kinds"];
for (const s of splits) { const u = new Set(); let n = 0; for (const p of s.to) for (const x of p.uses) { u.add(x); n++; } if (u.size !== s.base.uses.length || n !== u.size) bad++; tsv.push([s.base.sid, s.base.key, s.to.map((p) => p.key).join(" | "), s.to.map((p) => p.names.join("/")).join(" ‖ "), s.base.uses.length, s.to.map((p) => JSON.parse(p.body).power.map((x) => `${x.rating}:${x.kva ?? ""}/${x.kw ?? ""}`).join(",")).join(" ‖ ")].join("\t")); }
console.log("splits where parts don't partition base uses:", bad);
fs.writeFileSync(S + "/splits.tsv", tsv.join("\n")); fs.writeFileSync(S + "/diffs.json", JSON.stringify({ diffBody: diffBody.slice(0, 5), renDiff: renDiff.slice(0, 5) }, null, 1));
console.log("sample renamed:", renamed.slice(0, 3).map(([r, p]) => r.id + " -> " + p.id).join("; "));
console.log("split sizes:", JSON.stringify(splits.reduce((m, s) => (m[s.to.length] = (m[s.to.length] || 0) + 1, m), {})));
