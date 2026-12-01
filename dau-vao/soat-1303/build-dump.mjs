// build() của một bên → JSON theo khoá động cơ: số đông (số) của cyl / disp / bore / compr sau geoKeep, cờ hình học, calcL,
// `win` chữ. node build-dump.mjs <dir> <out.json>
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const [D, OUT] = process.argv.slice(2);
const CB = await import(pathToFileURL(path.join(D, "suppliers/config-bot.mjs")).href);
const CAT = globalThis.GenbidCatalog, SN = globalThis.GenbidSpecNorm;
const cn = path.join(D, "suppliers/cn");
const S = fs.readdirSync(cn).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(cn, f), "utf8")));
const rowsMap = CB.rowsMapOf(S);
const res = CAT.build(S);
const engines = (res.engines || res).filter?.((e) => e.kind === "engine" || !e.kind) || [];
const out = {};
const num = (u, f) => {
  const r = SN.normalizeRecord({ ...u, specs: [f] }, rowsMap.get(`${u.supplierId}|${u.table}`))[0];
  if (!r || r.missing.some((m) => !["unit", "layout", "order"].includes(m))) return null;
  if (f.key === "cyl") return r.count ?? null;
  if (f.key === "disp") return r.num != null && (r.unit === "L" || !r.unit) ? r.num : null;
  if (f.key === "bore") return r.bore?.bore && r.bore?.stroke ? `${+r.bore.bore}×${+r.bore.stroke}` : null;
  if (f.key === "compr") return r.num ?? null;
  return null;
};
for (const e of engines) {
  const uses = e.uses || [];
  const geo = CB.geoRows(uses, rowsMap);
  const rec = { model: e.model, n: uses.length, good: geo.good, bad: geo.bad, text: {} };
  for (const sp of e.specs || []) if (["cyl", "disp", "bore", "compr"].includes(sp.key)) rec.text[sp.key] = sp.win ?? null;
  const owner = new Map();
  for (const k of ["cyl", "disp", "bore", "compr"]) {
    const all = [];
    for (const u of uses) for (const f of u.specs || []) if (f.key === k) { const x = num(u, f); if (x != null) { const ff = { ...f, supplierId: u.supplierId, n: u.n, line: u.line }; owner.set(ff, u); all.push([ff, x]); } }
    if (!all.length) continue;
    const kept = k === "cyl" || k === "disp" ? CB.geoKeep(all, k, geo, (f) => owner.get(f)) : all;
    const figs = kept.map(([f, x]) => [f.supplierId, x]);
    const mj = k === "disp" ? CB.majorityRound(figs) : CB.majorityOf(figs);
    const votes = {}; for (const [s, x] of figs) { (votes[x] ||= new Set()).add(s); }
    rec[k] = { win: mj?.win ?? null, votes: Object.fromEntries(Object.entries(votes).map(([v, ss]) => [v, ss.size]).sort((a, b) => b[1] - a[1])), droppedByGeo: all.length - kept.length };
  }
  const hasDisp = uses.some((u) => (u.specs || []).some((f) => f.key === "disp"));
  if (!hasDisp) {
    // như config-bot: dòng đầu có bore + cyl (theo từng dòng); ghi tập số calcL các dòng cho ra
    const cs = new Set();
    for (const u of uses) {
      const bs = (u.specs || []).find((f) => f.key === "bore"), z = (u.specs || []).find((f) => f.key === "cyl");
      const b = bs && num(u, bs), c = z && num(u, z);
      if (b && c) { const [d, s] = b.split("×").map(Number); if (d > 50 && s > 50) cs.add(Math.round(Math.PI / 4 * d * d * s * c / 1e4) / 100); }
    }
    if (cs.size) rec.calcL = [...cs].sort((a, b) => a - b);
  }
  out[e.key] = rec;
}
fs.writeFileSync(OUT, JSON.stringify(out));
console.log(D, Object.keys(out).length, "khoá");
