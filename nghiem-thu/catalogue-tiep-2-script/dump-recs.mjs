// In mọi bản ghi fromSupplier của mọi NCC (một dòng JSON / bản ghi, theo nội dung, bỏ chỉ số dòng / bảng) để so trước ↔ sau.
// node dump-recs.mjs <gốc repo> <out>
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const [root, out] = process.argv.slice(2);
for (const f of ["conversions.js", "catalog.js"]) await import(pathToFileURL(path.join(root, "web", f)).href);
const C = globalThis.GenbidCatalog;
const dir = path.join(root, "suppliers", "cn");
const drop = new Set(["row", "table", "idx", "rowIndex", "tableIndex"]);
const canon = (v) => Array.isArray(v) ? v.map(canon) : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort().filter((k) => !drop.has(k)).map((k) => [k, canon(v[k])])) : v;
const lines = [];
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".json")).sort()) {
  const s = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
  for (const o of C.fromSupplier(s)) lines.push(JSON.stringify(canon({ sup: s.id, ...o })));
}
lines.sort();
fs.writeFileSync(out, lines.join("\n") + "\n");
console.log(lines.length);
