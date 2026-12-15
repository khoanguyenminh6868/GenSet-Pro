// thử: header + rows → bản ghi fromSupplier
import path from "node:path";
import { pathToFileURL } from "node:url";
const WT = process.env.WT || "/home/user/wt-saonon";
for (const f of ["conversions.js", "catalog.js"]) await import(pathToFileURL(path.join(WT, "web", f)).href);
const C = globalThis.GenbidCatalog;
const [header, ...rows] = JSON.parse(process.argv[2]);
const S = { id: "saonon", name: "x", role: "genset_oem", sources: [{ n: 5001, url: "u" }], specTables: [{ n: 5001, title: process.argv[3] || "Catalog X — (50Hz)", header: [header], rows }] };
for (const o of C.fromSupplier(S)) console.log(JSON.stringify({ kind: o.kind, model: o.model, genset: o.genset, freq: o.freq, power: o.power, other: o.other, specs: (o.specs || []).map((s) => [s.key, s.value, s.label]), enc: o.encSpecs && o.encSpecs.map((s) => [s.key, s.value, s.enc]) }));
