// node cdiff.mjs <wtOld> <wtNew> <id> — content diff of every record of a supplier (no n / position): lost, added, and records whose
// genset+engine+freq is on both sides with figures changed.
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [, , A, B, id] = process.argv;
const load = async (wt) => {
  delete globalThis.GenbidCatalog;
  for (const f of ["conversions.js", "catalog.js"]) await import(pathToFileURL(path.join(wt, "web", f)).href + "?" + Math.random());
  const C = globalThis.GenbidCatalog;
  const S = JSON.parse(fs.readFileSync(path.join(wt, "suppliers", "cn", `${id}.json`), "utf8"));
  return C.fromSupplier(S, []).map((o) => {
    const m = {};
    for (const [l, v] of Object.entries(o.power || {})) for (const [u, x] of Object.entries(v || {})) m[`${l}.${u}`] = x;
    for (const s of o.specs || []) m[s.key] = s.value;
    for (const s of o.encSpecs || []) m[s.key + "@enc"] = s.value;
    return { n: o.n, id: [o.kind, o.genset || "", o.model || "", o.freq || "", (o.makes || []).map((x) => x.name).sort().join("/")].join(" | "), f: JSON.stringify(Object.fromEntries(Object.entries(m).sort())) };
  });
};
const a = await load(A), b = await load(B);
const cnt = (xs) => { const m = new Map(); for (const x of xs) { const k = x.id + " " + x.f; m.set(k, (m.get(k) || []).concat(x.n)); } return m; };
const ma = cnt(a), mb = cnt(b);
const lost = [], added = [];
for (const [k, v] of ma) { const w = mb.get(k) || []; for (let i = w.length; i < v.length; i++) lost.push(`n${v[i]} ${k}`); }
for (const [k, v] of mb) { const w = ma.get(k) || []; for (let i = w.length; i < v.length; i++) added.push(`n${v[i]} ${k}`); }
console.log(`${id}: ${a.length} → ${b.length}; mất ${lost.length}, thêm ${added.length}`);
for (const l of lost) console.log("MẤT", l);
if (process.argv.includes("-a")) for (const l of added) console.log("THÊM", l);
