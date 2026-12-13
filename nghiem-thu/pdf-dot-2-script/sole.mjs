// node sole.mjs <wt> : thông số mà bản ghi mới của PDF đợt 2 là nguồn duy nhất (cùng loại + khoá mã, không NCC khác / bản ghi khác ghi khoá đó)
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [, , wt] = process.argv;
await import(pathToFileURL(path.join(wt, "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const NEW = (o) => (o.supplierId === "penlucky" && o.n === 5001) || (["long-gen", "uleengen", "mecca-power"].includes(o.supplierId) && C.isSheetNo(o.n));
const all = [];
for (const f of fs.readdirSync(path.join(wt, "suppliers", "cn")).filter((x) => x.endsWith(".json"))) {
  const s = JSON.parse(fs.readFileSync(path.join(wt, "suppliers", "cn", f), "utf8"));
  for (const o of C.fromSupplier(s)) all.push(o);
}
const key = (o) => `${o.kind}|${C.keyOf(o.model)}`;
const by = new Map();
for (const o of all) { const k = key(o); if (!by.has(k)) by.set(k, []); by.get(k).push(o); }
const out = [];
for (const o of all.filter(NEW)) {
  const others = by.get(key(o)).filter((x) => !NEW(x));
  if (!others.length) { out.push(`${o.supplierId}\t${o.n}\t${o.genset}\t${o.kind} ${o.model}\tmã mới (không bản ghi nào khác)\t${(o.specs || []).map((s) => s.key).join(",")}${o.power ? ",power" : ""}`); continue; }
  const keys = new Set(others.flatMap((x) => (x.specs || []).map((s) => s.key)));
  const sole = (o.specs || []).map((s) => s.key).filter((k) => !keys.has(k));
  if (sole.length) out.push(`${o.supplierId}\t${o.n}\t${o.genset}\t${o.kind} ${o.model}\tthông số chỉ ở bản ghi này\t${sole.join(",")}`);
}
console.log(out.join("\n"));
