// notes.mjs <wt> <id> <n> : ghi chú fromSupplier + specs bản ghi của một bảng
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [, , WT, id, n] = process.argv;
await import(pathToFileURL(path.join(WT, "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const S = JSON.parse(fs.readFileSync(path.join(WT, "suppliers", "cn", id + ".json"), "utf8"));
const notes = [];
const recs = C.fromSupplier({ ...S, specTables: S.specTables.filter((t) => t.n === +n) }, notes);
for (const x of notes) console.log("note", JSON.stringify(x).slice(0, 300));
for (const r of recs) console.log(r.kind, r.model, r.genset, r.freq, JSON.stringify(r.power), JSON.stringify(r.specs.map((s) => [s.key, s.value, s.unitCell])));
