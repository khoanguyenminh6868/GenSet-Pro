// node models.mjs <wt> <id> [cn.json] — bản ghi tổ máy của một NCC: n, model, công suất, Hz, động cơ, vài thông số
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const [, , wt, id, file] = process.argv;
await import(pathToFileURL(path.join(wt, "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const S = JSON.parse(fs.readFileSync(file || path.join(wt, "suppliers", "cn", `${id}.json`), "utf8"));
for (const o of C.fromSupplier(S, [])) {
  if (o.kind !== "engine") continue;
  const sp = Object.fromEntries((o.specs || []).map((s) => [s.key, s.value]));
  console.log([o.n, o.genset, JSON.stringify(o.power), o.freq, o.model, (o.other || {}).model || "", sp.cylinders || "", sp.displacement || "", sp.governor || ""].join("\t"));
}
