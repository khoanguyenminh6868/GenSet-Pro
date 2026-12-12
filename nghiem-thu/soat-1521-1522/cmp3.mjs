import fs from "node:fs";
const A = JSON.parse(fs.readFileSync(process.argv[2] + "/r-base.json")), B = JSON.parse(fs.readFileSync(process.argv[2] + "/r-pr.json"));
const prOfUse = new Map(); for (const r of B) for (const u of r.uses) prOfUse.set(u, r);
let bad = 0, n = 0;
for (const r of A) { const parts = new Map(); for (const u of r.uses) { const p = prOfUse.get(u); parts.set(p.id, p); } if (parts.size < 2) continue; n++;
  const b = JSON.parse(r.body); const sets = { power: new Set(), engines: new Set(), alternators: new Set(), freq: new Set(), engineMakes: new Set() }; let rows = 0;
  for (const p of parts.values()) { const q = JSON.parse(p.body); rows += q.rows; for (const x of q.power) sets.power.add(JSON.stringify(x)); for (const x of q.engines) sets.engines.add(JSON.stringify(x)); for (const x of q.alternators) sets.alternators.add(JSON.stringify(x)); for (const x of q.freq) sets.freq.add(x); for (const x of q.engineMakes) sets.engineMakes.add(x); }
  const eq = (a, S) => a.length === S.size && a.every((x) => S.has(typeof x === "object" ? JSON.stringify(x) : x));
  const ok = rows === b.rows && eq(b.power, sets.power) && eq(b.engines, sets.engines) && eq(b.alternators, sets.alternators) && eq(b.freq, sets.freq) && eq(b.engineMakes, sets.engineMakes);
  if (!ok) { bad++; console.log("khác:", r.id, rows, b.rows, b.power.length, sets.power.size); } }
console.log("nhóm tách:", n, " phần hợp lại KHÁC thân khoá gốc:", bad);
