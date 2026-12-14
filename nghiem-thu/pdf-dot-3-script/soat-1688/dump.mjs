// Mã riêng của phiên soát: dump mọi bản ghi fromSupplier lees-power của một worktree.
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [, , wt, out] = process.argv;
await import(pathToFileURL(path.join(wt, "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const S = JSON.parse(fs.readFileSync(path.join(wt, "suppliers", "cn", "lees-power.json"), "utf8"));
const recs = C.fromSupplier(S, []);
fs.writeFileSync(out, JSON.stringify(recs));
console.log(recs.length, Object.keys(recs[0]).join(","));
console.log(JSON.stringify(recs.find(r=>(r.specs||[]).length>8)).slice(0,1500));
