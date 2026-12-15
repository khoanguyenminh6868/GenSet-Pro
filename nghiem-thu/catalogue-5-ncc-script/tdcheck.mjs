// node tdcheck.mjs <wt> <textdir> — every tide record of n5001/5002 against the raw PDF text: a line whose 8th cell is the set model,
// prime kW/kVA = cells 1/2, standby kW/kVA = 3/4, engine = 5, controller = 7; frequency of the file; no other spec.
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [, , wt, dir] = process.argv;
for (const f of ["conversions.js", "catalog.js"]) await import(pathToFileURL(path.join(wt, "web", f)).href);
const C = globalThis.GenbidCatalog;
const S = JSON.parse(fs.readFileSync(path.join(wt, "suppliers", "cn", "tide-power.json"), "utf8"));
const cells = (l) => l.trim().replace(/^\|/, "").split("|").map((c) => c.trim());
const F = { 5001: ["50Hz-Diesel-Genset-Selector-Sheets-v2603", 50], 5002: ["60Hz-Diesel-Genset-Selector-Sheets-v2603", 60] };
const T = Object.fromEntries(Object.entries(F).map(([n, [f]]) => [n, fs.readFileSync(path.join(dir, f + ".txt"), "utf8").split("\n").map(cells)]));
let ok = 0, bad = 0, vals = 0;
const recs = C.fromSupplier(S, []).filter((o) => o.n === 5001 || o.n === 5002);
for (const o of recs) {
  const sp = Object.fromEntries((o.specs || []).map((s) => [s.key, s.value])), P = o.power || {};
  const good = T[o.n].some((c) => c[7] === o.genset && P.prime?.kW === +c[0] && P.prime?.kVA === +c[1] && P.standby?.kW === +c[2] && P.standby?.kVA === +c[3]
    && C.keyOf(o.model) === C.keyOf(c[4]) && sp.controller === c[6] && Object.keys(sp).join() === "controller" && Object.keys(P).length === 2 && o.freq === F[o.n][1]);
  vals += 4 + 1 + 1 + 1;
  if (good) ok++; else { bad++; console.log("LỆCH", o.n, o.genset, o.model, JSON.stringify(P), JSON.stringify(sp), o.freq); }
}
console.log(`bản ghi khớp chữ PDF: ${ok}, lệch: ${bad}, giá trị soát: ${vals}; dòng bảng ${S.specTables.filter((t) => t.n >= 5001).reduce((a, t) => a + t.rows.length, 0)}`);
