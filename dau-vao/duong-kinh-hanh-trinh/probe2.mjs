// Records with a bore-only spec (one figure): per supplier/table, the bore label and whether the table has a stroke label, and where.
import { loadSide } from "/home/user/GenSet-Pro/suppliers/spec-diff.mjs";
const { C, S } = loadSide(process.argv[2] || "/home/user/GenSet-Pro");
const BW = /bore|缸径|cylinder\s*diameter/i, SW = /stroke|storke|strock|stoke|行程|冲程/i;
const g = new Map();
for (const s of S) {
  if (s.status === "incomplete") continue;
  const tabs = new Map((s.specTables || []).map((t) => [t.n, t]));
  for (const o of C.fromSupplier(s)) {
    for (const b of (o.specs || []).filter((x) => x.key === "bore")) {
      if (/[*×xX/]/.test(b.value) || SW.test(b.label)) continue;
      const k = `${s.id} n${o.n} t${o.table ?? ""}`;
      if (!g.has(k)) {
        const t = tabs.get(o.n);
        const lines = t ? [...(t.header || []), ...(t.rows || [])] : [];
        const sl = lines.filter((l) => SW.test(l) && !/\b(2|4|two|four)[\s-]*(stroke|cycle)|[四二24]\s*冲程/i.test(l)).slice(0, 3);
        g.set(k, { label: b.label, ex: `${o.kind} ${o.model}=${b.value}`, n: 0, stroke: sl.map((l) => l.slice(0, 150)) });
      }
      g.get(k).n++;
    }
  }
}
for (const [k, v] of g) console.log(`${k}\t${v.n}\t"${v.label}"\t${v.ex}\n      ${v.stroke.join("\n      ") || "(no stroke line)"}`);
