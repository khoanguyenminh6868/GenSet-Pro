import fs from "node:fs";import path from "node:path";import crypto from "node:crypto";import { pathToFileURL } from "node:url";
const [,, wt, dump, out] = process.argv; const root = path.resolve(wt);
for (const f of ["conversions.js", "catalog.js", "spec-norm.js", "spec-std.js"]) await import(pathToFileURL(path.join(root, "web", f)).href);
const SE = await import(pathToFileURL(path.join(root, "suppliers/std-engine.mjs")).href);
const API = await import(pathToFileURL(path.join(root, "web/api/specstd.js")).href);
const docs = JSON.parse(fs.readFileSync(dump, "utf8")).filter((d) => d.part === "engine");
const fields = [...SE.FIELDS, ...SE.CHECK_FIELDS];
const rows = docs.map((d) => { const x = { id: d.id, hash: d.hash, model: d.model, make: d.make }; for (const f of fields) if (d.fields[f]) x[`f_${f}`] = d.fields[f]; return API.rowOf(x, fields, false, true, true); });
// JSON round trip như HTTP
const wire = JSON.parse(JSON.stringify(rows));
const m = SE.indexOf(wire), other = SE.otherOf(m);
const ser = {};
for (const [k, v] of m) ser[k] = { std: v, other: other?.get(k) ?? null };
const s = JSON.stringify(ser);
fs.writeFileSync(out, s);
console.log(wt, "keys", m.size, "other", other?.size, "bytes", s.length, crypto.createHash("sha256").update(s).digest("hex").slice(0, 16));
