// node facts.mjs <wt> <out.tsv>: mọi fact của modelFacts (stdKeys) thành dòng "khoá | NCC | key | value | unit | dòng"; so hai gốc bằng diff / comm
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const [wt, out] = process.argv.slice(2);
for (const f of ["conversions.js", "catalog.js"]) await import(pathToFileURL(path.join(wt, "web", f)).href);
const C = globalThis.GenbidCatalog;
const { loadSuppliers } = await import(pathToFileURL(path.join(wt, "suppliers", "quality.mjs")).href);
const { modelFacts } = await import(pathToFileURL(path.join(wt, "suppliers", "config-bot.mjs")).href);
const list = loadSuppliers(path.join(wt, "suppliers", "cn"));
const facts = modelFacts(C.build(list), list, { stdKeys: true });
const rows = [];
for (const [k, fs_] of facts) for (const f of fs_) rows.push([k, f.supplierId, f.key, f.value ?? "", f.unit ?? "", f.n ?? "", String(f.line ?? "").slice(0, 160)].join("\t"));
rows.sort();
fs.writeFileSync(out, rows.join("\n") + "\n");
console.log(list.length, "NCC", rows.length, "fact");
