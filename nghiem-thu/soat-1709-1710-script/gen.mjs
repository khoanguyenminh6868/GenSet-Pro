import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const R = process.argv[2], OUT = process.argv[3], TARGET = process.argv[4].split(",");
for (const f of ["conversions.js","catalog.js","spec-norm.js","spec-std.js","to-may.js"]) await import(pathToFileURL(path.join(R,"web",f)).href);
const { standardOf } = await import(pathToFileURL(path.join(R,"suppliers","spec-standard.mjs")).href);
const { gensetModelOf, partDocOf } = await import(pathToFileURL(path.join(R,"web","api","specstd.js")).href);
const TM = globalThis.GenbidToMay, CAT = globalThis.GenbidCatalog;
const dir = path.join(R,"suppliers","cn");
const list = fs.readdirSync(dir).filter(f=>f.endsWith(".json")).sort().map(f=>JSON.parse(fs.readFileSync(path.join(dir,f),"utf8"))).filter(s=>s&&s.status!=="incomplete");
const built = CAT.build(list);
const rows = TM.indexOf(built, CAT.gensetKeyOf);
const docs = standardOf(list, { built });
const gdocs = new Map(docs.filter(d=>d.part==="genset").map(d=>[d.supplierId,d]));
const edocs = new Map(docs.filter(d=>d.part==="engine").map(d=>[d.key,d]));
const pick = []; const seen = new Set();
for (const k of TARGET) { let n = 0; for (const r of rows) { if (n>=2) break; if (!(r.engines||[]).some(e=>e.key===k)) continue; if (seen.has(r.id)) continue; pick.push([k,r]); seen.add(r.id); n++; } }
const GENSET = {}, PART = {}, picked = [];
for (const [k,r] of pick) { const d = gdocs.get(r.sid); const m = d?.models?.[r.key]; if (!m) continue; (GENSET[r.sid] ||= {})[r.key] = gensetModelOf({ id: d.id, hash: d.hash }, m, r.key, "model"); picked.push({ eng: k, sid: r.sid, key: r.key, model: r.model, id: r.id });
  for (const e of r.engines||[]) { const ed = edocs.get(e.key); if (ed) PART[`engine:${e.key}`] = partDocOf({ id: ed.id, hash: ed.hash, model: ed.model, make: ed.make, suppliers: ed.suppliers, fields: ed.fields }, "engine", e.key); } }
fs.writeFileSync(OUT, JSON.stringify({ GENSET, PART, picked, nrows: rows.length }));
console.log(R, rows.length, "rows", picked.length, "picked");
