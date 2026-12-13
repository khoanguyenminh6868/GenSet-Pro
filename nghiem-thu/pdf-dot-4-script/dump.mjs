// node dump.mjs <wt> <id> [n...] — bản ghi tờ (n 1001+) của một NCC: tổ máy, loại, model, công suất, tần số, nhiên liệu, thông số; ghi chú
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const [, , wt, id, ...ns] = process.argv;
await import(pathToFileURL(path.join(wt, "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const S = JSON.parse(fs.readFileSync(path.join(wt, "suppliers", "cn", `${id}.json`), "utf8"));
const notes = [];
const recs = C.fromSupplier(S, notes).filter((o) => C.isSheetNo(+o.n) && (!ns.length || ns.includes(String(o.n))));
for (const o of recs) {
  console.log(`n${o.n} ${o.kind} ${o.genset} | ${o.model} | makes ${JSON.stringify((o.makes || []).map((m) => m.make || m))} | ${JSON.stringify(o.power)} | ${o.freq} Hz | fuel ${o.fuel || "-"} ${o.fuelFrom || ""} ${o.fuelWhy || ""}`);
  for (const sp of [...(o.specs || []), ...(o.encSpecs || [])]) console.log(`    ${sp.key}: ${sp.value}${sp.unitCell ? " [" + sp.unitCell + "]" : ""} (${sp.label})${sp.build ? " " + sp.build : ""}`);
}
const nt = (S.specTables || []).filter((t) => C.isSheetNo(+t.n));
console.log("notes:");
for (const x of notes.slice(0, 80)) console.log("  ", JSON.stringify(x).slice(0, 300));
