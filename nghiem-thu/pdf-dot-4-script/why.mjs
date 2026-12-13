import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [, , id, logf, key, n] = process.argv;
await import(pathToFileURL(path.resolve("web/catalog.js")).href);
const C = globalThis.GenbidCatalog;
const log = JSON.parse(fs.readFileSync(logf, "utf8"));
for (const u of log[key].slice(0, +n || 8)) {
  const url = u.split("\t")[0], base = decodeURIComponent(new URL(url).pathname.split("/").pop()).replace(/\.pdf$/i, "");
  const t = fs.readFileSync(`/tmp/claude-0/s/199272376803/scratchpad/cache/${id}/${base}.txt`, "utf8").split("\n");
  const o = C.sheetPick(id, t);
  console.log(base.slice(0, 50), "|", t[0].slice(0, 40), "|", o ? `g=${o.genset} e=${o.engine} rows=${o.rows.length} notes=${JSON.stringify(o.notes).slice(0, 160)}` : "null");
}
