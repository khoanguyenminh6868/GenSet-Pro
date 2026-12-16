// usage: node dump-mf.mjs <WT> <out.json>   -- dump toàn bộ modelFacts (stdKeys true và false)
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const [WT, OUT] = process.argv.slice(2);
process.env.GENBID_SPEC_NORM = "1";
const B = await import(pathToFileURL(path.join(WT, "suppliers", "config-bot.mjs")).href);
const CAT = globalThis.GenbidCatalog;
const CN = path.join(WT, "suppliers", "cn");
const sups = fs.readdirSync(CN).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(CN, f), "utf8"))).filter((d) => d.status !== "incomplete");
const full = CAT.build(sups);
const res = {};
for (const std of [false, true]) {
  const m = B.modelFacts(full, sups, { stdKeys: std });
  const rows = [];
  for (const [k, arr] of m) for (const f of arr) rows.push({ k, key: f.key, value: f.value, rpm: f.rpm ?? null, rating: f.rating ?? null, kW: f.kW ?? null, sid: f.supplierId, n: f.n, line: f.line ?? null, unit: f.unit ?? null, sheet: !!f.sheet });
  res[std ? "std" : "plain"] = rows;
}
res.engines = full.engines.map((e) => e.key);
fs.writeFileSync(OUT, JSON.stringify(res));
console.log(WT, res.plain.length, res.std.length);
