import fs from "node:fs";
const { docs } = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const by = {};
for (const d of docs) for (const [k, l] of Object.entries(d.f)) (by[k] ||= []).push(d);
for (const [k, ds] of Object.entries(by)) console.log(k, ds.length, "model,", ds.reduce((n, d) => n + d.f[k].length, 0), "giá trị");
const brand = (k) => { const m = {}; for (const d of by[k] || []) m[d.brand] = (m[d.brand] || 0) + 1; return JSON.stringify(m); };
for (const k of Object.keys(by)) console.log("  brands", k, brand(k));
