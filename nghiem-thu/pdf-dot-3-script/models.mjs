// node models.mjs <worktree> <id> [regex] — tổ máy → động cơ@n của bản ghi fromSupplier (soát tên web)
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const [, , wt, id, re] = process.argv;
await import(pathToFileURL(path.join(wt, "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const s = JSON.parse(fs.readFileSync(path.join(wt, "suppliers", "cn", `${id}.json`), "utf8"));
const r = C.fromSupplier(s);
const g = new Map();
for (const o of r) { const k = o.genset || "-"; if (!g.has(k)) g.set(k, new Set()); g.get(k).add(`${o.kind[0]}:${o.model}@${o.n}${o.freq ? "/" + o.freq : ""}`); }
console.log(`${id}: ${r.length} bản ghi, ${g.size} tổ máy`);
for (const [k, v] of g) if (!re || new RegExp(re, "i").test(k)) console.log(k, [...v].join(" "));
