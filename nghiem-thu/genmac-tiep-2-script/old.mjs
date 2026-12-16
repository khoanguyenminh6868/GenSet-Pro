// node old.mjs <wt>: 40 bảng Tìm NCC cũ còn giữ của genmac: n, url (đuôi), tiêu đề, số dòng, dòng đầu; và số bản ghi mỗi bảng cho
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const R = process.argv[2];
for (const f of ["conversions.js", "catalog.js"]) await import(pathToFileURL(path.join(R, "web", f)).href);
const C = globalThis.GenbidCatalog;
const S = JSON.parse(fs.readFileSync(path.join(R, "suppliers/cn/genmac.json"), "utf8"));
const recs = C.fromSupplier(S, []);
for (const t of S.specTables.filter((t) => t.n >= 2003 && t.n < 5000)) {
  const src = S.sources.find((s) => s.n === t.n);
  const rs = recs.filter((o) => o.n === t.n);
  console.log([t.n, decodeURIComponent(src.url).split("/").pop(), t.title, t.header, t.rows.length, rs.length, rs.map((o) => `${o.genset}/${o.model}/${o.freq}`).join(","), ...t.rows].join("\t"));
}
