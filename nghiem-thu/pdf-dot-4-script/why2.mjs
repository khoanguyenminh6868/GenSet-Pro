// node why2.mjs <wt> <id> <log.json> <cache dir> [head regex] — tờ noSheet: in notes / thiếu gì của sheetPick
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const [, , wt, id, logf, cache, hre] = process.argv;
await import(pathToFileURL(path.join(wt, "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const log = JSON.parse(fs.readFileSync(logf, "utf8"));
const re = new RegExp(hre || ".");
const c = {};
for (const u of log.noSheet) {
  const f = path.join(cache, decodeURIComponent(u.split("/").pop()).replace(/\.pdf$/i, "") + ".txt");
  const t = fs.readFileSync(f, "utf8").split("\n");
  if (!re.test(t[0])) continue;
  const o = C.sheetPick(id, t);
  const k = !o ? "null" : `${o.genset ? "" : "no-genset "}${o.engine ? "" : "no-engine "}${o.rows.length < 3 ? "rows<3 " : ""}| ${(o.notes || []).map((n) => n[0] + ":" + String(n[2]).slice(0, 60)).join(" ; ")}`;
  (c[k] = c[k] || []).push(path.basename(f));
}
for (const [k, v] of Object.entries(c).sort((a, b) => b[1].length - a[1].length)) console.log(v.length, k, "  e.g.", v[0]);
