import fs from "node:fs";
const { docs } = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const k = process.argv[3], m = new Map();
for (const d of docs) for (const it of d.f[k] || []) { const v = JSON.stringify(it.value) + (it.cond ? " " + JSON.stringify(it.cond) : ""); if (!m.has(v)) m.set(v, new Set()); m.get(v).add(`${d.brand}:${d.key}`); }
for (const [v, s] of [...m].sort((a, b) => b[1].size - a[1].size || (a[0] < b[0] ? -1 : 1))) console.log(s.size + "\t" + v + "\t" + [...s].slice(0, 4).join(" "));
