// bản ghi n5001 / n5002 của genmac: số bản ghi, số có disp, chuẩn hoá disp, ghi chú bộ đọc
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const R = process.argv[2] || "/home/user/wt-genmac";
for (const f of ["conversions.js", "catalog.js", "spec-norm.js"]) await import(pathToFileURL(path.join(R, "web", f)).href);
const C = globalThis.GenbidCatalog, SN = globalThis.GenbidSpecNorm;
const S = JSON.parse(fs.readFileSync(path.join(R, "suppliers/cn/genmac.json"), "utf8"));
const notes = [];
const r = C.fromSupplier(S, notes).filter((o) => o.n >= 5001);
const d = r.filter((o) => o.specs.some((x) => x.key === "disp"));
console.log("bản ghi", r.length, "có disp", d.length);
const norm = d.map((o) => SN.normalizeRecord(o).find((x) => x.key === "disp"));
console.log("disp L", norm.filter((x) => x.unit === "L" && x.num != null && !x.missing.length).length, "khác", norm.filter((x) => !(x.unit === "L" && x.num != null && !x.missing.length)).map((x) => JSON.stringify(x)).slice(0, 5));
const m = {};
for (const x of notes.filter((x) => x.n >= 5001)) m[x.reason] = (m[x.reason] || 0) + 1;
console.log(m);
if (process.argv[3]) fs.writeFileSync(process.argv[3], r.map((o) => [o.n, o.genset, o.model, o.freq, JSON.stringify(o.power), o.specs.map((x) => `${x.key}=${x.value}`).join(";"), (o.makes || []).map((x) => x.name).join("/")].join("\t")).join("\n") + "\n");
