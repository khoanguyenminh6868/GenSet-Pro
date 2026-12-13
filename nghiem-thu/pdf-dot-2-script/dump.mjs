// node dump.mjs <wt> <id> [lo] [hi] : records of tables n in [lo, hi] + catalog notes of those tables
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [, , wt, id, lo = "1001", hi = "1999"] = process.argv;
await import(pathToFileURL(path.join(wt, "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const S = JSON.parse(fs.readFileSync(path.join(wt, "suppliers", "cn", id + ".json"), "utf8"));
const notes = [];
const recs = C.fromSupplier(S, notes).filter((o) => o.n >= +lo && o.n <= +hi);
for (const o of recs) console.log(JSON.stringify({ n: o.n, k: o.kind, m: o.model, mk: (o.makes || []).map((x) => x.name), g: o.genset, f: o.freq, p: o.power, s: (o.specs || []).map((s) => `${s.key}=${s.value}${s.unitCell ? "[" + s.unitCell + "]" : ""}`), e: (o.encSpecs || []).map((s) => `${s.key}=${s.value}`) }));
for (const x of notes.filter((x) => { const t = S.specTables[x.table]; return t && t.n >= +lo && t.n <= +hi; })) console.log("NOTE", S.specTables[x.table].n, x.reason, "|", String(x.detail || "").slice(0, 120));
