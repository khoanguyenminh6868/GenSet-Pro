// node oldcov.mjs <wt> <id> <oldMin> <oldMax> <newMin> <newMax> — does every record of the old tables have a new record (same genset +
// engine + freq) with every old figure equal? Prints per old table: covered / differs / missing, and the old cells lost.
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [, , wt, id, a, b, c, d] = process.argv;
for (const f of ["conversions.js", "catalog.js"]) await import(pathToFileURL(path.join(wt, "web", f)).href);
const C = globalThis.GenbidCatalog;
const S = JSON.parse(fs.readFileSync(path.join(wt, "suppliers", "cn", `${id}.json`), "utf8"));
const recs = C.fromSupplier(S, []);
const inR = (o, lo, hi) => +o.n >= +lo && +o.n <= +hi;
const old = recs.filter((o) => inR(o, a, b)), neu = recs.filter((o) => inR(o, c, d));
const key = (o) => [o.kind, C.keyOf(o.genset || ""), C.keyOf(o.model || ""), o.freq || ""].join("|");
const flat = (o) => {
  const m = {};
  for (const [lvl, v] of Object.entries(o.power || {})) for (const [u, x] of Object.entries(v || {})) m[`power.${lvl}.${u}`] = String(x);
  for (const s of o.specs || []) m[s.key] = String(s.value);
  for (const s of o.encSpecs || []) m[s.key + "@enc"] = String(s.value);
  m.makes = (o.makes || []).map((x) => x.name).sort().join("/");
  return m;
};
const byN = {};
for (const o of old) {
  const cands = neu.filter((x) => key(x) === key(o));
  const fo = flat(o);
  let res;
  if (!cands.length) res = { kind: "missing" };
  else {
    const best = cands.map((x) => { const fx = flat(x); const lost = Object.entries(fo).filter(([k, v]) => v !== "" && fx[k] !== v).map(([k, v]) => `${k}: ${v} → ${fx[k] ?? "∅"}`); return { x, lost }; }).sort((p, q) => p.lost.length - q.lost.length)[0];
    res = best.lost.length ? { kind: "differs", lost: best.lost } : { kind: "covered" };
  }
  (byN[o.n] ||= []).push({ g: o.genset, m: o.model, f: o.freq, ...res });
}
const out = { covered: [], partial: [] };
for (const [n, xs] of Object.entries(byN)) {
  const ok = xs.every((x) => x.kind === "covered");
  (ok ? out.covered : out.partial).push(+n);
  if (!ok || process.argv.includes("-v")) for (const x of xs) console.log(`n${n}\t${x.kind}\t${x.g}\t${x.m}\t${x.f}\t${(x.lost || []).join("; ")}`);
}
const tabs = (S.specTables || []).filter((t) => +t.n >= +a && +t.n <= +b).map((t) => t.n);
const norec = tabs.filter((n) => !byN[n]);
console.log(`old tables ${tabs.length}, covered ${out.covered.length}, partial ${out.partial.length}, tables without records ${norec.length} ${norec.join(",")}`);
fs.writeFileSync(path.join(process.env.TMPOUT || ".", `${id}-oldcov.json`), JSON.stringify({ ...out, norec }, null, 1));
