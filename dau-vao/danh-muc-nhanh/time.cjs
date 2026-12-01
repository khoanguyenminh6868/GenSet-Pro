// node time.cjs <base catalog.js> <new catalog.js> <suppliers/cn> [vòng] : CPU + wall của build() + origin (như worker),
// xen kẽ gốc / mới; thêm ca mới "lưu đủ" và "1 NCC đổi" (bản đọc qua structuredClone như IndexedDB).
const fs = require("fs"), path = require("path");
const [baseFile, newFile, dir, rounds = 2] = process.argv.slice(2);
const load = (file) => { const g = {}; new Function("module", "globalThis", fs.readFileSync(file, "utf8").replace('})(typeof window !== "undefined" ? window : globalThis);', "})(globalThis);"))(undefined, g); return g.GenbidCatalog; };
const read = () => fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"))).filter((s) => s?.id && s.status !== "incomplete");
const go = (C, sups) => { const cat = C.build(sups); for (const e of [...cat.engines, ...cat.alternators, ...cat.controllers]) { const b = C.brandOf(e); e.origin = { brand: b.length ? b : ["?"], made: C.madeOf(e) }; } return cat; };
const meas = (label, f) => { const c = process.cpuUsage(), w = Date.now(); f(); const u = process.cpuUsage(c); console.log(label.padEnd(28), "CPU", ((u.user + u.system) / 1e6).toFixed(1), "s  wall", ((Date.now() - w) / 1000).toFixed(1), "s"); };
let saved = null;
for (let r = 0; r < +rounds; r++) {
  meas("gốc, dựng từ đầu", () => go(load(baseFile), read()));
  meas("mới, lưu trống", () => { const C = load(newFile), sups = read(); go(C, sups); saved = new Map(sups.map((s) => [s.id, C.readsOf(s)]).filter(([, x]) => x).map(([id, x]) => [id, structuredClone(x)])); });
  meas("mới, lưu đủ", () => { const C = load(newFile), sups = read(); for (const s of sups) if (saved.has(s.id)) C.useReads(s, structuredClone(saved.get(s.id))); go(C, sups); });
  meas("mới, 1 NCC đổi (depco)", () => { const C = load(newFile), sups = read(); for (const s of sups) if (saved.has(s.id) && s.id !== "depco-power") C.useReads(s, structuredClone(saved.get(s.id))); go(C, sups); });
}
