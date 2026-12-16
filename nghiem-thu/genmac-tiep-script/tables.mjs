// in mọi bảng đọc ra (tiêu đề + dòng) của 2 catalogue từ một gốc repo
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const R = process.argv[2];
for (const f of ["conversions.js", "catalog.js"]) await import(pathToFileURL(path.join(R, "web", f)).href);
const { CATALOG_TEXT, readCatalog } = await import(pathToFileURL(path.join(R, "suppliers", "catalog-text.mjs")).href);
const FILES = { 5001: "GENMAC_CG50Hz-Industrial", 5002: "GENMAC_CG60Hz-Industrial" };
for (const n of [5001, 5002]) {
  const txt = fs.readFileSync(`/tmp/claude-0/s/573107770276/scratchpad/gm/t${n}.txt`, "utf8");
  const r = readCatalog(CATALOG_TEXT.genmac.find((x) => x.file === FILES[n]), txt, `Catalog ${FILES[n]}`);
  for (const t of r.tables) for (const row of t.rows) console.log(`${n}\t${t.title.replace(/^Catalog \S+ — /, "")}\t${row}`);
}
