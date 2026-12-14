import fs from "node:fs";import path from "node:path";import crypto from "node:crypto";import { pathToFileURL } from "node:url";
const root = path.resolve(process.argv[2]);
for (const f of ["conversions.js", "catalog.js", "spec-norm.js", "spec-std.js"]) await import(pathToFileURL(path.join(root, "web", f)).href);
const CAT = globalThis.GenbidCatalog, SN = globalThis.GenbidSpecNorm;
const dir = path.join(root, "suppliers/cn");
const list = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"))).filter((s) => s && s.status !== "incomplete");
const built = CAT.build(list);
const h = (x) => crypto.createHash("sha256").update(JSON.stringify(x)).digest("hex").slice(0, 16);
const res = {};
for (const [k, v] of Object.entries(built)) res[k] = Array.isArray(v) ? { n: v.length, h: h(v) } : { h: h(v) };
// normalizeRecord over all spec records (specs of every engine/alternator/controller/genset entry)
let nrec = 0; const hs = crypto.createHash("sha256");
const walk = (e) => { for (const sp of e.specs || []) { try { for (const v of sp.values || []) { nrec++; hs.update(JSON.stringify(SN.normalizeRecord ? SN.normalizeRecord({ label: sp.key, value: v.value }) : 0)); } } catch {} } };
for (const k of ["engines", "alternators", "controllers"]) for (const e of built[k] || []) walk(e);
res.normSample = { n: nrec, h: hs.digest("hex").slice(0, 16) };
console.log(process.argv[2], JSON.stringify(res));
