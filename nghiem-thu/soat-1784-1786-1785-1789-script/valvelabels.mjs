// node valvelabels.mjs <wtA> <wtB>: mọi ô nhãn (ô tiêu đề + ô đầu mỗi dòng) có "valve" / 气门 trong cn/*.json: specKey bên A ↔ B
import fs from "node:fs"; import path from "node:path";
const [, , A, B] = process.argv;
const load = (wt) => { const w = {}; new Function("window", "module", fs.readFileSync(path.join(wt, "web/catalog.js"), "utf8"))(w, undefined); return w.GenbidCatalog; };
const CA = load(A), CB = load(B);
const cells = (r) => String(r).trim().replace(/^\|/, "").split("|").map((c) => c.trim());
const seen = new Map();
const dir = path.join(A, "suppliers", "cn");
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".json")).sort()) {
  let s; try { s = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")); } catch { continue; }
  for (const t of s.specTables || []) {
    const labs = [];
    for (const h of t.header || []) for (const c of cells(h)) labs.push(["H", c]);
    for (const r of t.rows || []) { const c = cells(r); if (c[0]) labs.push(["R", c[0]]); }
    for (const [k, l] of labs) {
      if (!/valve|气门|气阀|氣門/i.test(l)) continue;
      const key = `${f}|${t.n}|${k}|${l}`;
      if (seen.has(key)) continue;
      seen.set(key, [CA.specKey(l), CB.specKey(l)]);
    }
  }
}
const rows = [...seen].map(([k, [a, b]]) => `${k}\t${a}\t${b}`);
fs.writeFileSync(process.argv[4] || "/dev/stdout", rows.join("\n") + "\n");
