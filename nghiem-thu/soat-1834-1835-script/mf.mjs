import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [WT, OUT] = process.argv.slice(2);
process.env.GENBID_SPEC_NORM = "1";
const B = await import(pathToFileURL(path.join(WT, "suppliers", "config-bot.mjs")).href);
const CAT = globalThis.GenbidCatalog;
const dir = path.join(WT, "suppliers/cn");
const sups = fs.readdirSync(dir).filter(f => f.endsWith(".json")).sort().map(f => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"))).filter(d => d.status !== "incomplete");
const full = CAT.build(sups);
const facts = B.modelFacts(full, sups);
const o = {}; for (const [k, v] of facts) o[k] = v;
fs.writeFileSync(OUT, JSON.stringify(o));
// also catalog engine keys
fs.writeFileSync(OUT + ".cat.json", JSON.stringify({ engines: full.engines.map(e => e.key), gensets: (full.gensets||[]).length, alts: (full.alternators||[]).length }));
console.log("keys", Object.keys(o).length, "engines", full.engines.length);
