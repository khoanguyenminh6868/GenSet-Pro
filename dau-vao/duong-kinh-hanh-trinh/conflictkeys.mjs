import fs from "node:fs";
import { loadSide } from "/home/user/GenSet-Pro/suppliers/spec-diff.mjs";
const [a, b] = ["cand-old.json", "cand-new.json"].map((f) => JSON.parse(fs.readFileSync(process.argv[2] + "/" + f, "utf8")));
const { C, S } = loadSide("/home/user/GenSet-Pro");
const cat = C.build(S.filter((s) => s.status !== "incomplete"));
const n1 = (v) => { const m = String(v).replace(",", ".").match(/\d+(?:\.\d+)?/); return m ? +m[0] : null; };
const out = [];
for (const e of cat.engines) {
  const x = a.geo[e.key] || [0, 0], y = b.geo[e.key] || [0, 0];
  if (x[0] === y[0] && x[1] === y[1]) continue;
  const dv = new Set(), cv = new Set();
  for (const u of e.uses) for (const s of u.specs || []) { if (s.key === "disp") { const z = n1(s.value); if (z) dv.add(z); } if (s.key === "cyl") { const z = n1(s.value); if (z) cv.add(z); } }
  if (dv.size > 1 || cv.size > 1) out.push(`${e.model}\t geo ${x.join("/")}→${y.join("/")}\t disp {${[...dv].join(",")}}\t cyl {${[...cv].join(",")}}\t NCC ${new Set(e.uses.map((u) => u.supplierId)).size}`);
}
console.log(out.length); console.log(out.join("\n"));
