// node shape.mjs <wt> <id,...> — ghi chú "giá trị không đúng dạng" của các bảng tờ theo NCC + khoá (+ giá trị mẫu)
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const [, , wt, ids] = process.argv;
await import(pathToFileURL(path.join(wt, "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
for (const id of ids.split(",")) {
  const s = JSON.parse(fs.readFileSync(path.join(wt, "suppliers", "cn", `${id}.json`), "utf8"));
  const notes = [];
  C.fromSupplier(s, notes);
  const c = {};
  for (const n of notes) if (/không đúng dạng/.test(n.reason)) { const k = String(n.detail).split(":")[0]; (c[k] = c[k] || { n: 0, ex: new Set() }).n++; c[k].ex.add(String(n.detail).slice(0, 60)); }
  console.log(id, Object.entries(c).map(([k, v]) => `${k} ${v.n} [${[...v.ex].slice(0, 4).join(" ¦ ")}]`).join("\n   "));
}
