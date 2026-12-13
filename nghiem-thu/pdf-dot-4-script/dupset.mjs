import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [, , id] = process.argv;
await import(pathToFileURL(path.resolve("web/catalog.js")).href);
const C = globalThis.GenbidCatalog;
const s = JSON.parse(fs.readFileSync(`suppliers/cn/${id}.json`, "utf8"));
const m = new Map();
for (const o of C.fromSupplier(s)) if (o.kind === "engine" && o.genset && C.isSheetNo(+o.n)) { const k = C.gensetKeyOf(o.genset) + "|" + C.keyOf(o.model); m.set(k, [...(m.get(k) || []), o.n]); }
for (const [k, ns] of m) if (new Set(ns).size > 1) console.log(k, [...new Set(ns)].join(","));
