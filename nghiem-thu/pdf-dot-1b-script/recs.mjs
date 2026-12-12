// in: <cn json> <n> → records of that table
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [,, root, id, n] = process.argv;
await import(pathToFileURL(path.join(root, "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const S = JSON.parse(fs.readFileSync(path.join(root, "suppliers", "cn", id + ".json"), "utf8"));
const recs = C.fromSupplier(S).filter((o) => String(o.n) === n);
for (const o of recs) console.log(JSON.stringify({ kind: o.kind, model: o.model, genset: o.genset, freq: o.freq, power: o.power, specs: (o.specs||[]).map(s=>s.key+"="+s.value), enc: (o.encSpecs||[]).map(s=>s.key+"="+s.value) }));
