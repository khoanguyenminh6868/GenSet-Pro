import fs from "node:fs";
const A = JSON.parse(fs.readFileSync("std-base.json")), B = JSON.parse(fs.readFileSync("std-pr.json"));
const unflat = (F, prefix) => { const o = {}; for (const k in F) if (k.startsWith(prefix)) { const p = k.slice(prefix.length).split("/").filter(Boolean); let c = o; for (let i = 0; i < p.length; i++) { const last = i === p.length - 1; if (last) c[p[i]] = JSON.parse(F[k]); else c = c[p[i]] ??= {}; } } return o; };
const norm = (v) => v && typeof v === "object" ? (Array.isArray(v) ? v.map(norm) : Object.fromEntries(Object.keys(v).sort().map(k => [k, norm(v[k])]))) : v;
// arrays-in-objects come as index keys; convert objects with all-numeric keys to arrays
const arr = (v) => { if (v && typeof v === "object") { const ks = Object.keys(v); const r = Object.fromEntries(ks.map(k => [k, arr(v[k])])); return ks.length && ks.every(k => /^\d+$/.test(k)) ? ks.sort((a,b)=>a-b).map(k => r[k]) : r; } return v; };
const out = {};
const ids = ["genset:teksan", "engine:403D11G", "engine:404D22G", "engine:1103A33G", "engine:4M06G2D0/S", "engine:TWD1683GE", "alternator:S5L1DF4"];
for (const id of ids) {
  const a = arr(unflat(A, id + "/")), b = arr(unflat(B, id + "/"));
  fs.writeFileSync(`sem-${id.replace(/[:\/]/g,"_")}-a.json`, JSON.stringify(a, null, 1)); fs.writeFileSync(`sem-${id.replace(/[:\/]/g,"_")}-b.json`, JSON.stringify(b, null, 1));
  console.log(id, Object.keys(a).length, Object.keys(b).length);
}
