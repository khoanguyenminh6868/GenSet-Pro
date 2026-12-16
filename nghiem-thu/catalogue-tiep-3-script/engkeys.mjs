// Mã động cơ (keyOf) của bản ghi thêm / đổi: danh sách cho cmp.mjs. node engkeys.mjs <added.txt> [<gone.txt>] > out
import fs from "node:fs";
await import("/home/user/base/web/conversions.js"); await import("/home/user/base/web/catalog.js");
const C = globalThis.GenbidCatalog;
const keys = new Set();
for (const f of process.argv.slice(2)) for (const l of fs.readFileSync(f, "utf8").split("\n").filter(Boolean)) {
  const o = JSON.parse(l);
  const e = o.kind === "engine" ? o.model : o.other;
  if (e) keys.add(C.keyOf(e));
}
console.log([...keys].sort().join("\n"));
