// node try.mjs <json file with {title, header, rows, id?}>
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const wt = process.cwd();
for (const f of ["conversions.js", "catalog.js"]) await import(pathToFileURL(path.join(wt, "web", f)).href);
const C = globalThis.GenbidCatalog;
const t = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const S = { id: t.id || "genmac", country: "it", role: "genset_oem", names: { en: "X" }, sources: [{ n: 5001, url: "x" }], specTables: [{ n: 5001, title: t.title, header: t.header, rows: t.rows }] };
const notes = [];
for (const o of C.fromSupplier(S, notes)) {
  console.log(`${o.kind} ${o.genset || ""} | ${o.model} | ${(o.makes || []).map((m) => m.name || m.make || JSON.stringify(m)).join("/")} | ${JSON.stringify(o.power)} | ${o.freq || ""}Hz | fuel ${o.fuel||""}`);
  for (const sp of [...(o.specs || []), ...(o.encSpecs || []).map((s) => ({ ...s, key: s.key + "@enc" }))]) console.log(`    ${sp.key}: ${sp.value} (${sp.label})`);
}
for (const n of notes.slice(0, 10)) console.log("note", JSON.stringify(n).slice(0, 200));
