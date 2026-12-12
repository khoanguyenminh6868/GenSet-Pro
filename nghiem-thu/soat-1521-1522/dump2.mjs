import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const root = process.argv[2], out = process.argv[3];
for (const f of ["conversions.js", "catalog.js", "spec-norm.js", "to-may.js"]) await import(pathToFileURL(path.join(root, "web", f)).href);
const CAT = globalThis.GenbidCatalog, TM = globalThis.GenbidToMay;
const dir = path.join(root, "suppliers/cn");
const list = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"))).filter((s) => s && s.status !== "incomplete");
const built = CAT.build(list);
const rows = TM.indexOf(built, CAT.gensetKeyOf || CAT.keyOf);
const nm = (u) => (u.kind === "genset" ? u.model : u.genset);
const uid = (u) => JSON.stringify([u.supplierId, u.n ?? null, u.table ?? null, u.row ?? null, nm(u)]);
const o = rows.map((r) => ({ id: r.id, sid: r.sid, key: r.key, model: r.model, names: [...new Set(r.uses.map(nm))].sort(), uses: r.uses.map(uid).sort(), body: JSON.stringify({ power: r.power, freq: r.freq, engines: r.engines, alternators: r.alternators, engineMakes: r.engineMakes, rows: r.rows, noCode: r.noCode, makeVia: r.makeVia ?? null }) }));
fs.writeFileSync(out, JSON.stringify(o));
// catalog-level: engines/alternators/controllers keys + uses count
const part = (a) => a.map((e) => [e.key, e.uses.length, e.make ?? "", e.model]);
fs.writeFileSync(out + ".parts", JSON.stringify({ engines: part(built.engines), alternators: part(built.alternators), controllers: part(built.controllers || []), gensets: built.gensets.map((e) => [e.key, e.uses.length, e.model]) }));
console.log(root, rows.length);
