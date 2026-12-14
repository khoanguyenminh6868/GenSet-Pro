// node keys.mjs <wt> — số bản ghi tờ leesLS có từng khoá spec
import path from "node:path";
import fs from "node:fs";
import { pathToFileURL } from "node:url";
const wt = process.argv[2];
await import(pathToFileURL(path.join(wt, "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const S = JSON.parse(fs.readFileSync(path.join(wt, "suppliers/cn/lees-power.json"), "utf8"));
const title = new Map(S.specTables.map((t) => [t.n, t.title]));
const r = C.fromSupplier(S).filter((o) => /^Datasheet: LS/.test(title.get(+o.n) || ""));
const c = {};
for (const o of r) for (const s of [...(o.specs || []), ...(o.encSpecs || [])]) c[`${o.kind}.${s.key}`] = (c[`${o.kind}.${s.key}`] || 0) + 1;
console.log(r.length, c);
