import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [, , id, base] = process.argv;
await import(pathToFileURL(path.resolve("web/catalog.js")).href);
const C = globalThis.GenbidCatalog;
const t = fs.readFileSync(`/tmp/claude-0/s/199272376803/scratchpad/cache/${id}/${base}.txt`, "utf8").split("\n");
const a = C.sheetPick(id, t), b = C.sheetPick(id, a.rows);
const s = (x) => JSON.stringify(x && [x.genset, x.freq, x.power, x.brand, x.engine, x.alt, x.specs, x.encSpecs || []]);
console.log(s(a)); console.log(s(b));
