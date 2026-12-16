// liệt kê dòng bị bỏ của 2 catalogue genmac
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const R = process.argv[2] || "/home/user/GenSet-Pro";
for (const f of ["conversions.js", "catalog.js"]) await import(pathToFileURL(path.join(R, "web", f)).href);
const { CATALOG_TEXT, readCatalog } = await import(pathToFileURL(path.join(R, "suppliers", "catalog-text.mjs")).href);
const FILES = { 5001: "GENMAC_CG50Hz-Industrial", 5002: "GENMAC_CG60Hz-Industrial" };
const filter = process.argv[3] ? new RegExp(process.argv[3]) : null;
for (const n of [5001, 5002]) {
  const txt = fs.readFileSync(path.join(R, "suppliers/sources/genmac", `${n}.md`), "utf8").split("\n--- Toàn bộ chữ của PDF ---\n")[1];
  const r = readCatalog(CATALOG_TEXT.genmac.find((x) => x.file === FILES[n]), txt, `Catalog ${FILES[n]}`);
  console.log(`== ${n}: ${r.tables.length} bảng, ${r.tables.reduce((a, t) => a + t.rows.length, 0)} dòng, bỏ ${r.dropped.length}`);
  for (const d of r.dropped) if (!filter || filter.test(d.line + " " + d.why)) console.log(`${n}\t${d.section.replace(/^Catalog \S+ — /, "")}\t${d.why}\t${d.line}`);
}
