// node gmcheck.mjs <wt> <textdir> — every genmac record of n5001/5002: its figures against the raw PDF text (independent of the reader):
// the model's line "| model | … |" and the line right under it; 50 Hz: standby = cell 2 (LTP), prime = cell 3 (PRP), engine = cell 4,
// speed = cell 5, cyl = next[2], weight = next[last]; 60 Hz: prime kW/kVA = cells 2/3, standby kW/kVA = 4/5, engine 6, cyl / weight.
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [, , wt, dir] = process.argv;
for (const f of ["conversions.js", "catalog.js"]) await import(pathToFileURL(path.join(wt, "web", f)).href);
const C = globalThis.GenbidCatalog;
const S = JSON.parse(fs.readFileSync(path.join(wt, "suppliers", "cn", "genmac.json"), "utf8"));
const cells = (l) => l.trim().replace(/^\|/, "").split("|").map((c) => c.trim());
const raw = { 5001: "GENMAC_CG50Hz-Industrial", 5002: "GENMAC_CG60Hz-Industrial" };
const txt = Object.fromEntries(Object.entries(raw).map(([n, f]) => [n, fs.readFileSync(path.join(dir, f + ".txt"), "utf8").split("\n")]));
let ok = 0, bad = 0, vals = 0;
const num = (x) => (x == null ? null : +x);
for (const o of C.fromSupplier(S, []).filter((o) => o.n === 5001 || o.n === 5002)) {
  const L = txt[o.n];
  const hits = L.map((l, i) => i).filter((i) => cells(L[i])[0] === o.genset);
  const sp = Object.fromEntries((o.specs || []).map((s) => [s.key, s.value]));
  const good = hits.some((i) => {
    const a = cells(L[i]), b = cells(L[i + 1] || "");
    const exp = o.n === 5001
      ? { sk: num(a[1]), pk: num(a[2]), eng: a[3], speed: a[4], cyl: b[1], w: b[b.length - 1] }
      : { pw: num(a[1]), pk: num(a[2]), sw: num(a[3]), sk: num(a[4]), eng: a[5], cyl: b[1], w: b[b.length - 1] };
    const P = o.power || {};
    const t = [
      P.standby?.kVA === exp.sk, P.prime?.kVA === exp.pk, C.keyOf(o.model) === C.keyOf(exp.eng),
      sp.cyl === exp.cyl, sp.weight === exp.w,
      o.n === 5001 ? sp.speed === exp.speed && !P.prime?.kW && !P.standby?.kW : P.prime?.kW === exp.pw && P.standby?.kW === exp.sw,
      o.freq === (o.n === 5001 ? 50 : 60),
      Object.keys(sp).every((k) => ["cyl", "weight", "speed"].includes(k)),
    ];
    return t.every(Boolean);
  });
  vals += Object.keys(sp).length + Object.values(o.power || {}).reduce((s, v) => s + Object.keys(v).length, 0) + 1;
  if (good) ok++; else { bad++; console.log("LỆCH", o.n, o.genset, o.model, JSON.stringify(o.power), JSON.stringify(sp)); }
}
console.log(`bản ghi khớp chữ PDF: ${ok}, lệch: ${bad}, giá trị soát: ${vals}`);
