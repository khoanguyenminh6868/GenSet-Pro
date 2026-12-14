// usage: node dump.mjs <worktree> <out.json>   -- dumps standardOf(all suppliers) docs
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const root = path.resolve(process.argv[2]), out = process.argv[3];
const S = path.join(root, "suppliers");
for (const f of ["conversions.js", "catalog.js", "spec-norm.js", "spec-std.js"]) await import(pathToFileURL(path.join(root, "web", f)).href);
const CAT = globalThis.GenbidCatalog;
const dir = path.join(S, "cn");
const list = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"))).filter((s) => s && s.status !== "incomplete");
const built = CAT.build(list);
const { standardOf } = await import(pathToFileURL(path.join(S, "spec-standard.mjs")).href);
const docs = standardOf(list, { built });
fs.writeFileSync(out, JSON.stringify(docs));
console.log(root, "docs", docs.length, "engines", built.engines.length, "bytes", fs.statSync(out).size);
