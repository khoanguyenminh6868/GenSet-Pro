import fs from "node:fs"; import path from "node:path";
const R = process.argv[2], SNAP = process.argv[3], OUT = process.argv[4];
const snap = JSON.parse(fs.readFileSync(SNAP, "utf8"));
const dir = path.join(R, "suppliers", "cn");
const supplier = {};
for (const f of fs.readdirSync(dir).filter(f => f.endsWith(".json"))) { const s = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")); if (s && s.status !== "incomplete") supplier[s.id] = s; }
const rows = snap.docs.map(d => { const e = snap.engines[d.key] || {}; return { id: `engine:${d.key}`, key: d.key, hash: d.hash, model: e.model ?? null, make: e.make ?? null, fields: d.fields, ...(d.makers?.length ? { makers: d.makers, makerKeys: d.makerKeys } : {}), ...(d.unread ? { unread: d.unread } : {}) }; });
fs.writeFileSync(OUT, JSON.stringify({ colls: { supplier }, specstd: { engine: rows } }));
console.log(Object.keys(supplier).length, "NCC", rows.length, "doc", fs.statSync(OUT).size);
