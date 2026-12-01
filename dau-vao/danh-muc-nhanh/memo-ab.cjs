// node memo-ab.cjs <catalog.js> <suppliers/cn> [vòng] : CPU của build() cùng mã, có ghi nhớ ↔ memoOf trả thẳng hàm gốc, xen kẽ.
const fs = require("fs"), path = require("path");
const [file, dir, rounds = 3] = process.argv.slice(2);
const src = fs.readFileSync(file, "utf8");
const off = src.replace("const memoOf = (f, keyOf, copy = false) => {", "const memoOf = (f) => f; const memoOf0 = (f, keyOf, copy = false) => {");
if (off === src) throw new Error("không thấy memoOf");
const load = (code) => { const g = {}; new Function("module", "globalThis", code.replace('})(typeof window !== "undefined" ? window : globalThis);', "})(globalThis);"))(undefined, g); return g.GenbidCatalog; };
const read = () => fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"))).filter((s) => s?.id && s.status !== "incomplete");
const run = (label, code) => { const C = load(code), s = read(); const c = process.cpuUsage(), w = Date.now(); C.build(s); const u = process.cpuUsage(c); console.log(label, "CPU", ((u.user + u.system) / 1e6).toFixed(1), "s wall", ((Date.now() - w) / 1000).toFixed(1), "s"); };
for (let r = 0; r < +rounds; r++) { if (r % 2) { run("có nhớ  ", src); run("không nhớ", off); } else { run("không nhớ", off); run("có nhớ  ", src); } }
