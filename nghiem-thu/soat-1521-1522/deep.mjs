import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url"; import crypto from "node:crypto";
const root = process.argv[2];
for (const f of ["conversions.js", "catalog.js", "spec-norm.js"]) await import(pathToFileURL(path.join(root, "web", f)).href);
const CAT = globalThis.GenbidCatalog;
const dir = path.join(root, "suppliers/cn");
const list = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"))).filter((s) => s && s.status !== "incomplete");
const b = CAT.build(list);
const h = (x) => crypto.createHash("sha1").update(JSON.stringify(x, (k, v) => (v instanceof Set ? [...v].sort() : v instanceof Map ? [...v] : v))).digest("hex").slice(0, 12);
const out = { engines: h(b.engines), alternators: h(b.alternators), controllers: h(b.controllers), gensets: h(b.gensets), keys: Object.keys(b).join(","), n: [b.engines.length, b.alternators.length, b.controllers.length, b.gensets.length].join("/") };
// full-model facts used by config-bot: entries w/ make + uses count + genset names of engines
console.log(root, JSON.stringify(out));
