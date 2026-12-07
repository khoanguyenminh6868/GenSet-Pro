// B4: liệt kê MỌI tên nguồn bảo vệ / cảnh báo của bản chuẩn BĐK đang rơi vào nhóm "Tên khác" (protCanonAll rỗng).
//   node list.mjs <repo> <ctlall.json> <out.json>
// Mỗi tên: số model, NCC (ids), trường (protections / alarms), tên đã chuẩn hoá (protCore), id ENGINE_SRC của ctl-req (nếu có), mẫu raw.
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [repo, ctlFile, out] = process.argv.slice(2);
await import(pathToFileURL(path.join(repo, "web", "spec-std.js")).href);
const S = globalThis.GenbidSpecStd;
const R = await import(pathToFileURL(path.join(repo, "suppliers", "ctl-req.mjs")).href);
const docs = JSON.parse(fs.readFileSync(ctlFile, "utf8"));
const m = new Map();
let total = 0, rawN = 0;
for (const d of docs) for (const k of ["protections", "alarms"]) for (const it of d.fields[k] || []) {
  if (typeof it.value !== "string") continue;
  total++;
  const v = it.value.trim();
  if (S.protCanonAll(v).length) continue;
  rawN++;
  if (!m.has(v)) m.set(v, { name: v, models: new Set(), sups: new Set(), fields: new Set(), raws: [], eng: R.srcIds(v) });
  const e = m.get(v);
  e.models.add(d.key); e.fields.add(k);
  for (const s of it.ids || [it.src?.supplierId].filter(Boolean)) e.sups.add(s);
  if (e.raws.length < 3) e.raws.push({ model: d.key, raw: it.raw, src: it.src });
}
const list = [...m.values()].map((e) => ({ ...e, models: [...e.models].sort(), sups: [...e.sups].sort(), fields: [...e.fields].sort() }))
  .sort((a, b) => b.models.length - a.models.length || a.name.localeCompare(b.name));
fs.writeFileSync(out, JSON.stringify(list, null, 1));
console.log(JSON.stringify({ docs: docs.length, values: total, rawValues: rawN, rawNames: list.length }));
