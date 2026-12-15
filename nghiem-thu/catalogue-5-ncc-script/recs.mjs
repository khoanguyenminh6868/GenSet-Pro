// node recs.mjs <wt> <id> [nmin nmax] — mọi bản ghi của một NCC
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [, , wt, id, a, b] = process.argv;
await import(pathToFileURL(path.join(wt, "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const S = JSON.parse(fs.readFileSync(path.join(wt, "suppliers", "cn", `${id}.json`), "utf8"));
const notes = [];
const recs = C.fromSupplier(S, notes).filter((o) => (!a || +o.n >= +a) && (!b || +o.n <= +b));
for (const o of recs) {
  console.log(`n${o.n} ${o.kind} ${o.genset||""} | ${o.model} | ${(o.makes || []).map((m) => m.name || m.make || m).join("/")} | ${JSON.stringify(o.power)} | ${o.freq||""}Hz`);
  for (const sp of [...(o.specs || []), ...(o.encSpecs || []).map(s=>({...s,key:s.key+"@enc"}))]) console.log(`    ${sp.key}: ${sp.value}${sp.unitCell ? " [" + sp.unitCell + "]" : ""} (${sp.label})`);
}
