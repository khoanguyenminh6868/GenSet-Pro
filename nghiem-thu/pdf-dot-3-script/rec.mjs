// node rec.mjs <wt> <n...> — bản ghi fromSupplier của lees-power ở các n (cây hiện tại); in power/freq/specs
import path from "node:path";
import fs from "node:fs";
import { pathToFileURL } from "node:url";
const [, , wt, ...ns] = process.argv;
await import(pathToFileURL(path.join(wt, "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const S = JSON.parse(fs.readFileSync(path.join(wt, "suppliers/cn/lees-power.json"), "utf8"));
for (const o of C.fromSupplier(S).filter((o) => ns.includes(String(o.n)))) console.log(o.n, o.kind, o.genset, o.model, JSON.stringify(o.power), o.freq, JSON.stringify((o.specs || []).map((s) => [s.key, s.value])));
const t = S.specTables.find((t) => String(t.n) === ns[0]);
if (t) { const p = C.sheetPick("lees-power", t.rows); console.log("notes", JSON.stringify(p && p.notes)); }
