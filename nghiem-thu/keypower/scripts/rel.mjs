import fs from "node:fs"; import * as O from "./old-crawl.mjs"; import * as N from "file:///C:/Projects/GenSet%20Pro/wt-crawl-luot/suppliers/crawl-specs.mjs";
const R = "C:/Projects/GenSet Pro/wt-crawl-luot/suppliers/sources/"; const lost = new Map();
for (const id of ["elitech-power", "yongcai-elecmama"]) for (const f of fs.readdirSync(R + id)) { const t = fs.readFileSync(R + id + "/" + f, "utf8"); const b = new Set(N.tablesOf(t).flatMap((x) => x.rows)); for (const l of O.tablesOf(t).flatMap((x) => x.rows)) if (!b.has(l)) { const k = id + " " + l; lost.set(k, [...(lost.get(k) || []), f]); } }
for (const [k, v] of lost) console.log(v.length, k.slice(0, 170), v[0]);
