// node valvesrc.mjs <wtA> <wtB> out.tsv: mọi dòng tệp nguồn suppliers/sources/**/*.md có valves per cylinder / 气门: specKey từng ô nhãn ở A ↔ B
import fs from "node:fs"; import path from "node:path";
const [, , A, B, OUT] = process.argv;
const load = (wt) => { const w = {}; new Function("window", "module", fs.readFileSync(path.join(wt, "web/catalog.js"), "utf8"))(w, undefined); return w.GenbidCatalog; };
const CA = load(A), CB = load(B);
const re = /valves?\s*(per|\/)\s*cyl|气门/i;
const out = [];
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const root = path.join(A, "suppliers", "sources");
for (const f of walk(root).filter((x) => /\.(md|txt)$/.test(x)).sort()) {
  const lines = fs.readFileSync(f, "utf8").split(/\r?\n/);
  lines.forEach((l, i) => {
    if (!re.test(l)) return;
    const cs = l.replace(/^\|/, "").split("|").map((c) => c.trim());
    const hit = cs.filter((c) => re.test(c));
    for (const c of hit.length ? hit : [l.trim()]) out.push([path.relative(root, f), i + 1, c.slice(0, 80), CA.specKey(c), CB.specKey(c), l.trim().slice(0, 140)].join("\t"));
  });
}
fs.writeFileSync(OUT, out.join("\n") + "\n"); console.log(out.length);
