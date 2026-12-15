import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
import { built, docs } from "./load.mjs";
const WT = process.env.WT, S = globalThis.GenbidSpecStd, L = globalThis.GenbidLocDongCo;
const groupsOf = (e) => { const d = docs.get(e.key), f = d && d.fields, out = (e.specs || []).slice(); if (!f) return out;
  for (const [name, g] of Object.entries(S.GROUPS)) { if (g.part !== "engine" || g.add) continue; const c = S.groupOf(name, f, String); if (!c) continue;
    const ng = { key: g.catKey, std: c, values: c.values, sname: name, fields: Object.fromEntries(g.fields.filter((x) => f[x]).map((x) => [x, f[x]])), unread: d.unread || null }, i = out.findIndex((x) => x.key === g.catKey); if (i >= 0) out[i] = ng; else out.push(ng); }
  return out; };
const { makersRowOf, MAKER_SHEET } = await import(pathToFileURL(path.join(WT, "web", "api", "specstd.js")).href);
const rows = built.engines.map((e) => {
  const d = docs.get(e.key); const g = groupsOf(e);
  let k = L.withStd(L.keysOf(e), g);
  if (d?.makers?.length) { const r = makersRowOf({ id: d.id, makers: d.makers, makerKeys: d.makerKeys, ...Object.fromEntries(MAKER_SHEET.map((f) => [`s_${f}`, d.fields[f]])) }); k = L.withMakers(k, g, new Set(r.makers), { keys: new Set(r.makerKeys), sheet: r.sheet || null }); }
  return { key: e.key, k };
});
fs.writeFileSync(process.env.OUT, JSON.stringify(rows)); console.log("ok", rows.length);
