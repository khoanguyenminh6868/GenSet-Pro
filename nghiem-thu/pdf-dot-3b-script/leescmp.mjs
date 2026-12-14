// node leescmp.mjs <wt> <lees-a2.json> <ocr dir> — leaflet Mitsubishi (OCR, bảng theo cột) ↔ bản ghi tờ chữ lees (#1665)
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [, , wt, lf, dir] = process.argv;
await import(pathToFileURL(path.join(wt, "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const recs = C.fromSupplier(JSON.parse(fs.readFileSync(lf, "utf8")), []).filter((o) => o.kind === "engine" && /^LSSM/.test(o.genset || ""));
const read = (p) => { const L = fs.readFileSync(path.join(dir, `p3.${p}.txt`), "utf8").split("\n"); const row = (re) => { const l = L.find((x) => re.test(x)); return l ? l.replace(re, "").trim().split(/\s+/) : []; };
  return { model: row(/^\s*Model\s+/), pv: row(/^\s*Prime Power \(kVA\)\s+/), sv: row(/^\s*Standby Power \(kVA\)\s+/), pw: row(/^\s*Prime Power \(kW\)\s+/), sw: row(/^\s*Standby Power \(kW\)\s+/), eng: row(/^\s*Engine Model\s+/) }; };
const A = read("A"), B = read("B");
for (let i = 0; i < 9; i++) {
  const m = (A.model[i] || "").replace(/^Ls/, "LS"), v = (k) => (A[k][i] === B[k][i] ? A[k][i] : `${A[k][i]}|${B[k][i]}`);
  const r = recs.filter((o) => C.keyOf(o.genset) === C.keyOf(m));
  const have = r.map((o) => `n${o.n} ${o.model} ${o.power?.prime?.kW}/${o.power?.prime?.kVA} ${o.power?.standby?.kW}/${o.power?.standby?.kVA}`).join(" ; ");
  console.log([m, `${v("pw")}/${v("pv")} ${v("sw")}/${v("sv")}`, v("eng"), have].join("\t"));
}
