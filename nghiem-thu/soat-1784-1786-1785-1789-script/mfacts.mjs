// node mfacts.mjs <wt> <out.tsv> [filterRegex]: mọi fact của modelFacts (khoá, JSON) — tự viết cho soát độc lập
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [, , WT, OUT, FILT] = process.argv;
process.env.GENBID_SPEC_NORM = "1";
const B = await import(pathToFileURL(path.join(WT, "suppliers", "config-bot.mjs")).href);
const CAT = globalThis.GenbidCatalog;
const CN = path.join(WT, "suppliers", "cn");
const sups = fs.readdirSync(CN).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(CN, f), "utf8"))).filter((d) => d.status !== "incomplete");
const full = CAT.build(sups);
const facts = B.modelFacts(full, sups);
const re = FILT ? new RegExp(FILT) : null;
const out = [];
for (const [k, arr] of facts) {
  if (re && !re.test(k)) continue;
  for (const f of arr) out.push(`${k}\t${JSON.stringify(f, (kk, v) => (typeof v === "function" ? undefined : v))}`);
}
out.sort();
fs.writeFileSync(OUT, out.join("\n") + "\n");
console.log("keys", facts.size, "facts", out.length);
