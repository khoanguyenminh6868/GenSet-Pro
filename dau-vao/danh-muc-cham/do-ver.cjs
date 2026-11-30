// node do-ver.cjs <catalog.js> <cnDir> : một lần build() + origin trên cùng dữ liệu (mỗi phiên bản chạy tiến trình riêng).
const fs = require("fs"), path = require("path");
new Function("module", fs.readFileSync(process.argv[2], "utf8"))(undefined);
const C = globalThis.GenbidCatalog;
const dir = process.argv[3];
const sups = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"))).filter((s) => s?.id && s.status !== "incomplete");
const u0 = process.cpuUsage();
const a = Date.now();
const cat = C.build(sups);
const b = Date.now();
const cpu = process.cpuUsage(u0);
if (process.argv.includes("--cpu")) { console.log(JSON.stringify({ wall: (b - a) / 1000, cpu: +((cpu.user + cpu.system) / 1e6).toFixed(1), eng: cat.engines.length })); process.exit(0); }
for (const e of [...cat.engines, ...cat.alternators, ...cat.controllers]) { const x = C.brandOf(e); e.origin = { brand: x.length ? x : ["?"], made: C.madeOf(e) }; }
const c = Date.now();
// Lần hai trên CÙNG object (bộ nhớ rowsOf còn): chỉ phần gộp / finish.
const d = Date.now(); C.build(sups); const e2 = Date.now();
console.log(JSON.stringify({ build: (b - a) / 1000, origin: (c - b) / 1000, merge: (e2 - d) / 1000, eng: cat.engines.length, alt: cat.alternators.length, ctl: cat.controllers.length }));
