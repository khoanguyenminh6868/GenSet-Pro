import fs from "node:fs"; import { pathToFileURL } from "node:url";
await import(pathToFileURL("${R:-/home/user/wtA}/web/catalog.js").href); const C = globalThis.GenbidCatalog;
const s = JSON.parse(fs.readFileSync("${R:-/home/user/wtA}/suppliers/cn/keypower.json","utf8"));
const ns = new Set(C.fromSupplier(s, []).map(r=>r.n));
const miss = s.specTables.filter(t=>t.n>=1001&&t.n<2000&&!ns.has(t.n)); console.log(miss.map(t=>t.n+" "+t.title));
const by = new Map(); for (const r of C.fromSupplier(s, [])) if(r.n>=1576&&r.n<2000) by.set(r.n,(by.get(r.n)||0)+1); console.log([...by].filter(x=>x[1]>1));
