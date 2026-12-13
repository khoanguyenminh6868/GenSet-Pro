import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [,, wt, id, ...keys] = process.argv;
await import(pathToFileURL(path.join(wt, "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const S = JSON.parse(fs.readFileSync(path.join(wt, "suppliers", "cn", `${id}.json`), "utf8"));
const cnt = {};
for (const o of C.fromSupplier(S).filter((o) => C.isSheetNo(+o.n))) for (const sp of [...o.specs, ...(o.encSpecs||[])]) if (keys.includes(sp.key)) { const k = sp.key + " | " + sp.value.replace(/\d+(\.\d+)?/g, "N"); cnt[k] = (cnt[k] || 0) + 1; }
for (const [k, v] of Object.entries(cnt).sort((a, b) => b[1] - a[1])) console.log(v, k);
