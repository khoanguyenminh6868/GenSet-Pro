import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [, , wt, id] = process.argv;
await import(pathToFileURL(path.join(wt, "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const s = JSON.parse(fs.readFileSync(path.join(wt, "suppliers", "cn", `${id}.json`), "utf8"));
const m = new Map(); for (const o of C.fromSupplier(s)) if (o.genset) m.set(o.genset, (m.get(o.genset)||"") + (o.kind==="engine"? " "+o.model:""));
console.log(id, m.size, [...m].slice(0, 25).map(([g,e])=>g+":"+e.trim().split(" ")[0]).join(" | "));
