// node gmdry.mjs <wt> <textdir> <id> — run readCatalog on each CATALOG_TEXT file of a supplier, print tables + dropped
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [, , wt, dir, id, verbose] = process.argv;
for (const f of ["conversions.js", "catalog.js"]) await import(pathToFileURL(path.join(wt, "web", f)).href);
const { CATALOG_TEXT, readCatalog } = await import(pathToFileURL(path.join(wt, "suppliers", "catalog-text.mjs")).href);
for (const spec of CATALOG_TEXT[id]) {
  const text = fs.readFileSync(path.join(dir, `${spec.file}.txt`), "utf8");
  const { tables, dropped, missing } = readCatalog(spec, text, `Catalog ${spec.file}`);
  console.log(`== ${spec.file}: ${tables.length} bảng, ${tables.reduce((a, t) => a + t.rows.length, 0)} dòng, bỏ ${dropped.length}, missing ${missing.length}`);
  for (const m of missing) console.log("  MISSING", m);
  for (const t of tables) { console.log(`  ${t.title} — ${t.rows.length}`); if (verbose) for (const r of t.rows) console.log("     ", r); }
  const why = {};
  for (const d of dropped) why[d.why.replace(/[0-9.]+/g, "#")] = (why[d.why.replace(/[0-9.]+/g, "#")] || 0) + 1;
  for (const [w, k] of Object.entries(why)) console.log(`  bỏ ${k}: ${w}`);
  if (verbose === "d") for (const d of dropped) console.log("   D", d.why, "|", d.line.slice(0, 160));
}
