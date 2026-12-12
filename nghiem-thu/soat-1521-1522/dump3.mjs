import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const root = "/home/user/wt-1521";
for (const f of ["conversions.js", "catalog.js", "spec-norm.js", "to-may.js"]) await import(pathToFileURL(path.join(root, "web", f)).href);
const CAT = globalThis.GenbidCatalog, TM = globalThis.GenbidToMay;
const dir = path.join(root, "suppliers/cn");
const list = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"))).filter((s) => s && s.status !== "incomplete");
const built = CAT.build(list);
const rows = TM.indexOf(built, CAT.gensetKeyOf), rowsOld = TM.indexOf(built, CAT.keyOf);
const nm = (u) => (u.kind === "genset" ? u.model : u.genset);
const oldOf = new Map(); for (const r of rowsOld) for (const u of r.uses) oldOf.set(JSON.stringify([u.supplierId,u.n,u.table,u.row,nm(u)]), r.id);
const groups = new Map(); for (const r of rows) { const o = oldOf.get(JSON.stringify([r.uses[0].supplierId,r.uses[0].n,r.uses[0].table,r.uses[0].row,nm(r.uses[0])])); (groups.get(o) || groups.set(o, []).get(o)).push(r); }
const out = [];
for (const [o, rs] of groups) if (rs.length > 1) for (const r of rs) { const u = r.uses[0]; out.push({ old: o, key: r.key, names: [...new Set(r.uses.map(nm))], power: r.power.map((p) => `${p.rating} ${p.kva ?? "-"}kVA/${p.kw ?? "-"}kW ${p.hz ?? ""}Hz`).join("; "), eng: r.engines.map((e) => e.model).join(","), alt: r.alternators.map((e) => e.model).join(","), nuse: r.uses.length, src: `${u.supplierId} n${u.n} b${u.table} d${u.row}`, line: (u.line || (u.lines?.rows || []).join(" ") || "").slice(0, 200) }); }
fs.writeFileSync(process.argv[2], JSON.stringify(out, null, 1));
const l = out.map((x) => `${x.old}\t${x.key}\t${x.names.join("/")}\t${x.power}\t${x.eng}\t${x.alt}\t${x.nuse}\t${x.src}\t${x.line.replace(/\s+/g, " ")}`);
fs.writeFileSync(process.argv[2].replace(".json", ".tsv"), "base_key\tkey\tnames\tpower\tengine\talternator\tn_use\tsource\tline\n" + l.join("\n"));
console.log(out.length, "parts in", new Set(out.map((x) => x.old)).size, "groups");
